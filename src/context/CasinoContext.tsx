"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  GAMES,
  INITIAL_TOP_WINNERS,
  SIMULATED_NICKNAMES,
  type TopWinner,
} from "@/data/games";

export type NavSection = "SLOTS" | "LIVE CASINO" | "PROMOTIONS";
export type CurrencyCode = "RUB" | "USD" | "AZN";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateFromRub: number;
  betSteps: number[];
  depositPresets: number[];
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  RUB: {
    code: "RUB",
    symbol: "₽",
    name: "Российский рубль",
    rateFromRub: 1,
    betSteps: [25, 50, 100, 250, 500, 1000, 2500, 5000],
    depositPresets: [500, 1000, 2500, 5000, 10000, 25000],
  },
  USD: {
    code: "USD",
    symbol: "$",
    name: "Доллар США",
    rateFromRub: 1 / 90,
    betSteps: [0.5, 1, 2, 5, 10, 25, 50, 100],
    depositPresets: [10, 25, 50, 100, 250, 500],
  },
  AZN: {
    code: "AZN",
    symbol: "₼",
    name: "Азербайджанский манат",
    rateFromRub: 1.7 / 90,
    betSteps: [0.5, 1, 2, 5, 10, 25, 50, 100],
    depositPresets: [20, 50, 100, 250, 500, 1000],
  },
};

export const CURRENCY_LIST: CurrencyMeta[] = [
  CURRENCIES.RUB,
  CURRENCIES.USD,
  CURRENCIES.AZN,
];

export type SocialAuthProvider = "google" | "steam" | "telegram" | "facebook";

export interface RegisteredAccount {
  id?: string;
  username: string;
  email: string;
  password: string;
  provider?: SocialAuthProvider;
}

export interface TransactionRecord {
  id: string;
  type: "deposit" | "withdraw";
  amount: number;
  currency: CurrencyCode;
  symbol: string;
  methodLabel: string;
  destination?: string;
  createdAt: string;
  status: string;
}

export type NotificationCategory = "personal" | "general" | "finance";
export type NotificationStatus = "success" | "processing" | "info";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  status?: NotificationStatus;
  badgeText?: string;
  actionLabel?: string;
  actionType?: "deposit" | "promotions" | "game";
  actionHref?: string;
}

interface UserProfile {
  id: string;
  isLoggedIn: boolean;
  username: string;
  email: string;
  phone?: string;
  birthDate?: string;
  country?: string;
  emailVerified?: boolean;
  avatarUrl?: string;
  vipLevel: string;
  totalSpins: number;
  totalWonRub: number;
}

export type CashierTab = "deposit" | "withdraw" | "history";

export interface WagerState {
  depositTotal: number;
  requiredTurnover: number;
  wageredAmount: number;
  currency: CurrencyCode;
}

export interface DepositBonusStage {
  stage: 1 | 2 | 3;
  title: string;
  percent: number;
  freeSpins: number;
  badge: string;
  description: string;
}

export const DEPOSIT_BONUS_STAGES: DepositBonusStage[] = [
  {
    stage: 1,
    title: "Бонус на 1-й депозит: 100% + 70 FS",
    percent: 100,
    freeSpins: 70,
    badge: "1-Й ДЕПОЗИТ",
    description:
      "Пополните баланс впервые и после подтверждения депозита получите +100% бонусных средств и 70 бесплатных вращений.",
  },
  {
    stage: 2,
    title: "Бонус на 2-й депозит: 120% + 100 FS",
    percent: 120,
    freeSpins: 100,
    badge: "2-Й ДЕПОЗИТ",
    description:
      "Сделайте второй депозит и после подтверждения получите +120% к сумме пополнения и 100 бесплатных вращений.",
  },
  {
    stage: 3,
    title: "Бонус на 3-й депозит: 130% + 120 FS",
    percent: 130,
    freeSpins: 120,
    badge: "3-Й ДЕПОЗИТ",
    description:
      "Сделайте третий депозит и после подтверждения получите максимальный стартовый бонус +130% и 120 бесплатных вращений.",
  },
];

export const PROMO_FS_ALLOWED_SLUG = "fruit-blaze-deluxe";
export const PROMO_FS_ALLOWED_TITLE = "FRUIT BLAZE DELUXE";

export interface PromoFreeSpinsState {
  id: string;
  packageSpins: number;
  remainingSpins: number;
  status: "spinning" | "wagering" | "completed";
  wagerMultiplier: number; // 15x for <=20 FS, 30x for >=50 FS
  maxPostWagerUsd: number; // $5 for <=20 FS, $10 for >=50 FS
  maxTotalWinUsd: number; // $20 for <=20 FS, $30 for >=50 FS
  fsRawWinUsd: number;
  wagerRequiredUsd: number;
  wagerCompletedUsd: number;
  fsFundsLockedUsd: number;
  sourceLabel: string;
}

export interface UserBonusItem {
  id: string;
  title: string;
  description: string;
  badge: string;
  freeSpins?: number;
  bonusAmount?: number;
  currency?: CurrencyCode;
  source: "admin" | "deposit_stage" | "wheel";
  createdAt: string;
}

interface CasinoContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  depositCurrency: CurrencyCode;
  setDepositCurrency: (code: CurrencyCode) => void;
  wagerState: WagerState;
  remainingTurnover: number;
  isTurnoverMet: boolean;
  minWithdrawByDeposit: number | null;
  confirmedDepositsCount: number;
  activeDepositBonusStage: DepositBonusStage | null;
  userBonuses: UserBonusItem[];
  points: number;
  wheelLastSpinTs: number;
  setWheelLastSpinTs: (ts: number) => void;
  exchangePoints: () => {
    ok: boolean;
    error?: string;
    credited?: number;
    currency?: CurrencyCode;
    symbol?: string;
  };
  awardWheelPrize: (prize: {
    type: "points" | "fs" | "usd" | "btc";
    amount: number;
    label: string;
  }) => {
    ok: boolean;
    creditedAmount?: number;
    currency?: CurrencyCode;
    symbol?: string;
    error?: string;
  };
  promoFs: PromoFreeSpinsState | null;
  grantPromoFreeSpins: (spins: number, sourceLabel?: string) => void;
  recordPromoFsSpin: (winInCurrentCurrency: number) => {
    finished: boolean;
    creditedUsd: number;
    wagerRequiredUsd: number;
    wagerMultiplier: number;
  };
  canUseBonusBuy: (costInCurrentCurrency: number) => {
    ok: boolean;
    reason?: string;
  };
  currencyInfo: CurrencyMeta;
  balance: number; // Balance in currently selected currency
  formatMoney: (amountInCurrentCurrency: number) => string;
  convertFromRub: (rubAmount: number) => number;
  addBalance: (amountInCurrentCurrency: number) => void;
  deductBalance: (
    amountInCurrentCurrency: number,
    source?: "bet" | "withdraw"
  ) => boolean;
  user: UserProfile;
  isAccountBlocked: boolean;
  accountBlockReason: string | null;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  register: (
    username: string,
    email: string,
    password: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  updateAvatar: (dataUrl: string) => void;
  updateProfile: (payload: {
    username: string;
    email: string;
    phone?: string;
    birthDate?: string;
    country?: string;
  }) => { ok: boolean; error?: string };
  changePassword: (
    currentPassword: string,
    newPassword: string
  ) => { ok: boolean; error?: string };
  recordSpinStats: (wonAmountInCurrentCurrency: number, gameTitle?: string, gameSlug?: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  searchActive: boolean;
  setSearchActive: (active: boolean) => void;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  winners: TopWinner[];
  transactions: TransactionRecord[];
  addTransaction: (
    tx: Omit<TransactionRecord, "id" | "createdAt"> & {
      receiptDataUrl?: string;
      receiptFileName?: string;
    }
  ) => void;
  depositModalOpen: boolean;
  setDepositModalOpen: (open: boolean) => void;
  cashierTab: CashierTab;
  setCashierTab: (tab: CashierTab) => void;
  openCashier: (tab?: CashierTab) => void;
  profileModalOpen: boolean;
  setProfileModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (
    item: Omit<NotificationItem, "id" | "createdAt" | "read">
  ) => void;
}

const CasinoContext = createContext<CasinoContextValue | null>(null);

const STORAGE_KEY_BALANCE_RUB = "gameru_balance_rub_v4";
const STORAGE_KEY_CURRENCY = "gameru_currency_v3";
const STORAGE_KEY_DEPOSIT_CURRENCY = "gameru_deposit_currency_v1";
const STORAGE_KEY_USER = "gameru_user_profile_v3";
const STORAGE_KEY_ACCOUNTS = "gameru_registered_accounts";
const STORAGE_KEY_TRANSACTIONS = "gameru_transactions_v1";
const STORAGE_KEY_NOTIFICATIONS = "gameru_notifications_v2";
const STORAGE_KEY_WAGER = "gameru_wager_state_v1";
const STORAGE_KEY_USER_BONUSES = "gameru_user_bonuses_v1";
const STORAGE_KEY_CONFIRMED_DEPOSITS = "gameru_confirmed_deposits_v1";
const STORAGE_KEY_POINTS = "gameru_points_v1";
const STORAGE_KEY_PROMO_FS = "gameru_promo_fs_v1";

export const POINTS_TARGET = 1200;
export const POINTS_REWARD_USD = 8;

const DEFAULT_WAGER_STATE: WagerState = {
  depositTotal: 0,
  requiredTurnover: 0,
  wageredAmount: 0,
  currency: "RUB",
};

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  // Only game news / novelties (новинки и обновления игр) in Middle column: Общие
  {
    id: "notif-gen-1",
    category: "general",
    title: "Обновление GOLDEN OLYMPUS 6×5",
    message:
      "Запущена новая версия слота с Pay Anywhere, каскадами Tumble, 15 Free Spins и молниями Зевса до 100x.",
    createdAt: "Сегодня, 15:05",
    read: false,
    status: "info",
    badgeText: "НОВИНКА",
    actionLabel: "Играть",
    actionType: "game",
    actionHref: "/game/golden-olympus",
  },
  {
    id: "notif-gen-3",
    category: "general",
    title: "Новый режим COSMIC CUBES",
    message:
      "Ловите 3+ Космических куба для запуска 7 Free Spins с расширяющимся символом и липкими Wild-кубами.",
    createdAt: "Вчера, 18:30",
    read: false,
    status: "info",
    badgeText: "НОВИНКА",
    actionLabel: "Открыть слот",
    actionType: "game",
    actionHref: "/game/cosmic-cubes",
  },
];

const DEFAULT_BALANCE_RUB = 0;

const DEFAULT_USER: UserProfile = {
  id: "100482",
  isLoggedIn: false,
  username: "Гость",
  email: "",
  vipLevel: "GOLD VIP",
  totalSpins: 0,
  totalWonRub: 0,
};

function generateUserId(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function generateStrongInternalPassword(): string {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*";
  let result = "";
  for (let i = 0; i < 20; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function cleanUserNoticeText(text: string): string {
  return text
    .replace(/\s*\(\s*\/[a-zA-Z0-9_-]+\s*\)/g, "")
    .replace(/(^|\s)\/[a-zA-Z0-9_-]+(?=\s|$|[.,!?])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function CasinoProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [balanceRub, setBalanceRub] = useState<number>(DEFAULT_BALANCE_RUB);
  const [currency, setCurrencyState] = useState<CurrencyCode>("RUB");
  const [depositCurrency, setDepositCurrencyState] = useState<CurrencyCode>("RUB");
  const [wagerState, setWagerState] = useState<WagerState>(DEFAULT_WAGER_STATE);
  const [confirmedDepositsCount, setConfirmedDepositsCount] = useState<number>(0);
  const [userBonuses, setUserBonuses] = useState<UserBonusItem[]>([]);
  const [points, setPoints] = useState<number>(0);
  const [wheelLastSpinTs, setWheelLastSpinTsState] = useState<number>(0);
  const [promoFs, setPromoFs] = useState<PromoFreeSpinsState | null>(null);
  const hydratedRef = useRef<boolean>(false);
  const balanceRubRef = useRef<number>(DEFAULT_BALANCE_RUB);
  const serverAccountLoadedRef = useRef<string | null>(null);
  const lastServerUpdatedAtRef = useRef<number>(0);
  const pendingBalanceDeltaRubRef = useRef<number>(0);
  const inFlightPostCountRef = useRef<number>(0);
  const localMutationVersionRef = useRef<number>(0);
  const suppressNextPostRef = useRef<boolean>(false);
  const syncPostTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastBetTsRef = React.useRef<number>(0);

  // Single guarded balance setter: NEVER allows NaN, null, undefined, or negative values to overwrite balance
  const safeSetBalanceRub = useCallback(
    (
      nextOrUpdater: number | ((prev: number) => number),
      reason: string,
      meta?: Record<string, unknown>
    ) => {
      setBalanceRub((prev) => {
        const safePrev =
          typeof prev === "number" && Number.isFinite(prev) && prev >= 0
            ? prev
            : balanceRubRef.current;
        const rawNext =
          typeof nextOrUpdater === "function"
            ? nextOrUpdater(safePrev)
            : nextOrUpdater;

        if (
          typeof rawNext !== "number" ||
          !Number.isFinite(rawNext) ||
          rawNext < 0
        ) {
          console.error("[GAMERU][BALANCE] Blocked invalid balance update:", {
            reason,
            prevRub: safePrev,
            attemptedNextRub: rawNext,
            ...meta,
          });
          balanceRubRef.current = safePrev;
          return safePrev;
        }

        const roundedNext = Number(rawNext.toFixed(2));
        if (Math.abs(roundedNext - safePrev) > 0.001) {
          console.info("[GAMERU][BALANCE]", {
            reason,
            prevRub: safePrev,
            deltaRub: Number((roundedNext - safePrev).toFixed(2)),
            nextRub: roundedNext,
            ...meta,
          });
        }
        balanceRubRef.current = roundedNext;
        return roundedNext;
      });
    },
    []
  );
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>("SLOTS");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [winners, setWinners] = useState<TopWinner[]>(INITIAL_TOP_WINNERS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [cashierTab, setCashierTab] = useState<CashierTab>("deposit");
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(DEFAULT_NOTIFICATIONS);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [isAccountBlocked, setIsAccountBlocked] = useState(false);
  const [accountBlockReason, setAccountBlockReason] = useState<string | null>(null);

  // Hydrate persisted state from localStorage + collapse sidebar on mobile screens
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
    try {
      const savedBalance = localStorage.getItem(STORAGE_KEY_BALANCE_RUB);
      if (savedBalance !== null) {
        const parsed = parseFloat(savedBalance);
        if (!Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 0) {
          safeSetBalanceRub(parsed, "hydrate_local_storage");
        }
      }
      const savedCurrency = localStorage.getItem(STORAGE_KEY_CURRENCY) as CurrencyCode | null;
      if (savedCurrency && savedCurrency in CURRENCIES) {
        setCurrencyState(savedCurrency);
      }
      const savedDepositCurrency = localStorage.getItem(
        STORAGE_KEY_DEPOSIT_CURRENCY
      ) as CurrencyCode | null;
      if (savedDepositCurrency && savedDepositCurrency in CURRENCIES) {
        setDepositCurrencyState(savedDepositCurrency);
      }
      const savedWager = localStorage.getItem(STORAGE_KEY_WAGER);
      if (savedWager) {
        const parsedWager = JSON.parse(savedWager) as Partial<WagerState>;
        if (parsedWager && parsedWager.currency && parsedWager.currency in CURRENCIES) {
          setWagerState({
            depositTotal: Number(parsedWager.depositTotal) || 0,
            requiredTurnover: Number(parsedWager.requiredTurnover) || 0,
            wageredAmount: Number(parsedWager.wageredAmount) || 0,
            currency: parsedWager.currency,
          });
        }
      }
      const savedConfirmedCount = localStorage.getItem(STORAGE_KEY_CONFIRMED_DEPOSITS);
      if (savedConfirmedCount !== null) {
        const parsedCount = parseInt(savedConfirmedCount, 10);
        if (!Number.isNaN(parsedCount) && parsedCount >= 0) {
          setConfirmedDepositsCount(parsedCount);
        }
      }
      const savedBonuses = localStorage.getItem(STORAGE_KEY_USER_BONUSES);
      if (savedBonuses) {
        const parsedBonuses = JSON.parse(savedBonuses) as UserBonusItem[];
        if (Array.isArray(parsedBonuses)) {
          setUserBonuses(parsedBonuses);
        }
      }
      const savedPoints = localStorage.getItem(STORAGE_KEY_POINTS);
      if (savedPoints !== null) {
        const parsedPoints = parseInt(savedPoints, 10);
        if (!Number.isNaN(parsedPoints) && parsedPoints >= 0) {
          setPoints(parsedPoints);
        }
      }
      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      let hydratedUserId = DEFAULT_USER.id;
      if (savedUser) {
        const parsedUser = JSON.parse(savedUser) as Partial<UserProfile>;
        hydratedUserId = parsedUser.id || DEFAULT_USER.id;
        setUser({
          ...DEFAULT_USER,
          ...parsedUser,
          id: hydratedUserId,
        });
      }
      const savedPromoFs =
        localStorage.getItem(`gameru_promo_fs_user_${hydratedUserId}`) ||
        localStorage.getItem(STORAGE_KEY_PROMO_FS);
      if (savedPromoFs) {
        const parsedFs = JSON.parse(savedPromoFs) as PromoFreeSpinsState | null;
        if (parsedFs && typeof parsedFs.packageSpins === "number") {
          setPromoFs(parsedFs);
        }
      }
      const savedWheelTs = Number(
        localStorage.getItem(
          `gameru_wheel_last_spin_${hydratedUserId}`
        ) ||
          localStorage.getItem("gameru_wheel_last_spin_guest") ||
          "0"
      );
      if (Number.isFinite(savedWheelTs) && savedWheelTs > 0) {
        setWheelLastSpinTsState(savedWheelTs);
      }
      const savedAccounts = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
      if (savedAccounts) {
        setAccounts(JSON.parse(savedAccounts));
      }
      const savedTx = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
      if (savedTx) {
        const parsedTx = JSON.parse(savedTx) as TransactionRecord[];
        if (Array.isArray(parsedTx)) {
          setTransactions(
            parsedTx.map((tx) => ({
              ...tx,
              methodLabel: cleanUserNoticeText(tx.methodLabel),
              status: cleanUserNoticeText(tx.status),
            }))
          );
        }
      }
      const savedNotifications = localStorage.getItem(STORAGE_KEY_NOTIFICATIONS);
      if (savedNotifications) {
        const parsed = JSON.parse(savedNotifications) as NotificationItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNotifications(
            parsed.map((item) => ({
              ...item,
              title: cleanUserNoticeText(item.title),
              message: cleanUserNoticeText(item.message),
            }))
          );
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      hydratedRef.current = true;
    }
  }, []);

  const setWheelLastSpinTs = useCallback(
    (ts: number) => {
      setWheelLastSpinTsState((prev) => Math.max(prev, ts));
      try {
        const key = `gameru_wheel_last_spin_${user.isLoggedIn ? user.id : "guest"}`;
        localStorage.setItem(key, String(ts));
      } catch {
        // ignore
      }
    },
    [user.isLoggedIn, user.id]
  );

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_BALANCE_RUB, balanceRub.toFixed(2));
    } catch {
      // ignore
    }
  }, [balanceRub]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_CURRENCY, currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_DEPOSIT_CURRENCY, depositCurrency);
    } catch {
      // ignore
    }
  }, [depositCurrency]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_WAGER, JSON.stringify(wagerState));
    } catch {
      // ignore
    }
  }, [wagerState]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY_CONFIRMED_DEPOSITS,
        String(confirmedDepositsCount)
      );
    } catch {
      // ignore
    }
  }, [confirmedDepositsCount]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_USER_BONUSES, JSON.stringify(userBonuses));
    } catch {
      // ignore
    }
  }, [userBonuses]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_POINTS, String(points));
    } catch {
      // ignore
    }
  }, [points]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const key = `gameru_wheel_last_spin_${user.isLoggedIn ? user.id : "guest"}`;
      if (wheelLastSpinTs > 0) {
        localStorage.setItem(key, String(wheelLastSpinTs));
      }
    } catch {
      // ignore
    }
  }, [wheelLastSpinTs, user.isLoggedIn, user.id]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      const userFsKey = `gameru_promo_fs_user_${user.id}`;
      if (promoFs) {
        const raw = JSON.stringify(promoFs);
        localStorage.setItem(STORAGE_KEY_PROMO_FS, raw);
        localStorage.setItem(userFsKey, raw);
      } else {
        localStorage.removeItem(STORAGE_KEY_PROMO_FS);
        localStorage.removeItem(userFsKey);
      }
    } catch {
      // ignore
    }
  }, [promoFs, user.id]);

  // Persist complete account state (balance, currency, wheel cooldown, bonuses, wager, points, FS) to server DB
  useEffect(() => {
    if (
      !hydratedRef.current ||
      !user.isLoggedIn ||
      !user.id ||
      serverAccountLoadedRef.current !== user.id
    ) {
      return;
    }

    if (suppressNextPostRef.current) {
      suppressNextPostRef.current = false;
      return;
    }

    if (syncPostTimerRef.current) {
      clearTimeout(syncPostTimerRef.current);
    }

    syncPostTimerRef.current = setTimeout(async () => {
      const deltaToFlush = pendingBalanceDeltaRubRef.current;
      pendingBalanceDeltaRubRef.current = 0;
      const postMutationVersion = localMutationVersionRef.current;
      inFlightPostCountRef.current += 1;

      try {
        const res = await fetch("/api/user/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({
            userId: user.id,
            username: user.username,
            email: user.email,
            currency,
            depositCurrency,
            // NEVER send raw balanceRub to overwrite DB — only atomic balanceDeltaRub!
            balanceDeltaRub:
              Number.isFinite(deltaToFlush) && deltaToFlush !== 0
                ? deltaToFlush
                : undefined,
            lastServerUpdatedAt: lastServerUpdatedAtRef.current,
            points,
            wheelLastSpinTs,
            confirmedDepositsCount,
            wagerState,
            userBonuses,
            promoFs,
            force: deltaToFlush !== 0,
          }),
        });
        if (!res.ok) {
          // Re-queue unsent delta on network error
          if (Number.isFinite(deltaToFlush) && deltaToFlush !== 0) {
            pendingBalanceDeltaRubRef.current = Number(
              (pendingBalanceDeltaRubRef.current + deltaToFlush).toFixed(2)
            );
          }
          return;
        }
        const json = (await res.json()) as {
          ok?: boolean;
          insufficientFunds?: boolean;
          confirmedZeroBalance?: boolean;
          staleRejected?: boolean;
          account?: {
            id: string;
            balanceRub: number;
            updatedAt?: number;
          } | null;
        };
        if (json.account) {
          if (
            typeof json.account.updatedAt === "number" &&
            Number.isFinite(json.account.updatedAt)
          ) {
            lastServerUpdatedAtRef.current = Math.max(
              lastServerUpdatedAtRef.current,
              json.account.updatedAt
            );
          }
          const srvBal = json.account.balanceRub;
          const noNewerLocalMutation =
            postMutationVersion === localMutationVersionRef.current &&
            pendingBalanceDeltaRubRef.current === 0 &&
            inFlightPostCountRef.current <= 1;

          // Never wipe a positive balance to 0 unless DB explicitly confirmed zero balance
          const wouldUnsafeZero =
            srvBal === 0 &&
            balanceRubRef.current > 0 &&
            !json.confirmedZeroBalance;

          if (
            noNewerLocalMutation &&
            !wouldUnsafeZero &&
            typeof srvBal === "number" &&
            Number.isFinite(srvBal) &&
            srvBal >= 0 &&
            Math.abs(srvBal - balanceRubRef.current) > 0.009
          ) {
            suppressNextPostRef.current = true;
            safeSetBalanceRub(srvBal, "post_reconcile", {
              insufficientFunds: Boolean(json.insufficientFunds),
              deltaToFlush,
            });
          } else if (wouldUnsafeZero) {
            console.warn(
              "[GAMERU][BALANCE] Blocked unconfirmed zero balance from POST sync:",
              {
                localRub: balanceRubRef.current,
                srvBal,
                insufficientFunds: json.insufficientFunds,
              }
            );
          }
        }
      } catch {
        if (Number.isFinite(deltaToFlush) && deltaToFlush !== 0) {
          pendingBalanceDeltaRubRef.current = Number(
            (pendingBalanceDeltaRubRef.current + deltaToFlush).toFixed(2)
          );
        }
      } finally {
        inFlightPostCountRef.current = Math.max(
          0,
          inFlightPostCountRef.current - 1
        );
      }
    }, 180);

    return () => {
      if (syncPostTimerRef.current) clearTimeout(syncPostTimerRef.current);
    };
  }, [
    user.isLoggedIn,
    user.id,
    user.username,
    user.email,
    currency,
    depositCurrency,
    balanceRub,
    points,
    wheelLastSpinTs,
    confirmedDepositsCount,
    wagerState,
    userBonuses,
    promoFs,
  ]);

  const activeDepositBonusStage = useMemo<DepositBonusStage | null>(() => {
    if (confirmedDepositsCount === 0) return DEPOSIT_BONUS_STAGES[0]; // 1st: 100% + 70 FS
    if (confirmedDepositsCount === 1) return DEPOSIT_BONUS_STAGES[1]; // 2nd: 120% + 100 FS
    if (confirmedDepositsCount === 2) return DEPOSIT_BONUS_STAGES[2]; // 3rd: 130% + 120 FS
    return null; // After 3 confirmed deposits, hide starter deposit stages
  }, [confirmedDepositsCount]);

  const setDepositCurrency = useCallback((code: CurrencyCode) => {
    setDepositCurrencyState(code);
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(accounts));
    } catch {
      // ignore
    }
  }, [accounts]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
    } catch {
      // ignore
    }
  }, [transactions]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY_NOTIFICATIONS,
        JSON.stringify(notifications)
      );
    } catch {
      // ignore
    }
  }, [notifications]);

  const addNotification = useCallback(
    (item: Omit<NotificationItem, "id" | "createdAt" | "read">) => {
      const now = new Date();
      const createdAt = `Сегодня, ${now.toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
      const record: NotificationItem = {
        ...item,
        title: cleanUserNoticeText(item.title),
        message: cleanUserNoticeText(item.message),
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt,
        read: false,
      };
      setNotifications((prev) => [record, ...prev.slice(0, 59)]);
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const unreadNotificationsCount = useMemo(
    () => notifications.reduce((acc, item) => acc + (item.read ? 0 : 1), 0),
    [notifications]
  );

  const addTransaction = useCallback(
    (
      tx: Omit<TransactionRecord, "id" | "createdAt"> & {
        receiptDataUrl?: string;
        receiptFileName?: string;
      }
    ) => {
      const now = new Date();
      const createdAt = now.toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
      const txId = `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const { receiptDataUrl, receiptFileName, ...txFields } = tx;
      const record: TransactionRecord = {
        ...txFields,
        id: txId,
        createdAt,
      };
      setTransactions((prev) => [record, ...prev.slice(0, 49)]);

      const formattedAmount = `${tx.amount.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${tx.symbol}`;

      const rate = CURRENCIES[tx.currency].rateFromRub;
      const estimatedBalanceAfter = Number((balanceRub * rate).toFixed(2));

      // Send live Telegram Admin notification (idempotent via eventId, with receipt photo for card deposits)
      fetch("/api/events/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: tx.type,
          eventId: `evt-${txId}`,
          txId,
          userId: user.id,
          username: user.username,
          email: user.email || undefined,
          amount: tx.amount,
          currency: tx.currency,
          methodLabel: tx.methodLabel,
          destination: tx.destination,
          balanceAfter: estimatedBalanceAfter,
          status: tx.status,
          receiptDataUrl: tx.currency !== "USD" ? receiptDataUrl : undefined,
          receiptFileName: tx.currency !== "USD" ? receiptFileName : undefined,
        }),
      }).catch(() => {
        // non-blocking
      });

      if (tx.type === "deposit") {
        addNotification({
          category: "finance",
          title: `Заявка на депозит отправлена • +${formattedAmount} (${tx.currency})`,
          message: `Заявка через ${tx.methodLabel} ожидает подтверждения администратора. Баланс пополнится сразу после проверки.`,
          status: "processing",
          badgeText: "На проверке",
          actionLabel: "История операций",
          actionType: "deposit",
        });
      } else {
        addNotification({
          category: "finance",
          title: `Заявка на вывод отправлена • ${formattedAmount} (${tx.currency})`,
          message: `Заявка на вывод (${tx.methodLabel}) ожидает подтверждения администратора${
            tx.destination ? ` • ${tx.destination}` : ""
          }.`,
          status: "processing",
          badgeText: "На проверке",
          actionLabel: "Проверить статус",
          actionType: "deposit",
        });
      }
    },
    [addNotification, balanceRub, user.username, user.email]
  );

  // Simulate live winners feed
  useEffect(() => {
    const avatars = [
      "from-amber-400 to-orange-500",
      "from-sky-400 to-blue-600",
      "from-fuchsia-500 to-purple-600",
      "from-emerald-400 to-teal-600",
      "from-rose-400 to-red-600",
    ];
    const interval = setInterval(() => {
      const randomGame = GAMES[Math.floor(Math.random() * GAMES.length)];
      const randomNick =
        SIMULATED_NICKNAMES[Math.floor(Math.random() * SIMULATED_NICKNAMES.length)];
      const amount = Number((Math.random() * 85000 + 3500).toFixed(2));
      const newWinner: TopWinner = {
        id: `live-${Date.now()}`,
        nickname: randomNick,
        gameTitle: randomGame.title,
        gameSlug: randomGame.slug,
        amount,
        timeAgo: "только что",
        avatarBg: avatars[Math.floor(Math.random() * avatars.length)],
      };
      setWinners((prev) => [newWinner, ...prev.slice(0, 14)]);
    }, 9000);

    return () => clearInterval(interval);
  }, []);

  const currencyInfo = CURRENCIES[currency];

  const convertFromRub = useCallback(
    (rubAmount: number) => Number((rubAmount * currencyInfo.rateFromRub).toFixed(2)),
    [currencyInfo.rateFromRub]
  );

  const balance = useMemo(
    () => Number((balanceRub * currencyInfo.rateFromRub).toFixed(2)),
    [balanceRub, currencyInfo.rateFromRub]
  );

  const formatMoney = useCallback(
    (amountInCurrentCurrency: number) =>
      `${amountInCurrentCurrency.toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} ${currencyInfo.symbol}`,
    [currencyInfo.symbol]
  );

  const setCurrency = useCallback((code: CurrencyCode) => {
    setCurrencyState(code);
  }, []);

  const addBalance = useCallback(
    (amountInCurrentCurrency: number) => {
      if (
        typeof amountInCurrentCurrency !== "number" ||
        !Number.isFinite(amountInCurrentCurrency) ||
        amountInCurrentCurrency <= 0
      ) {
        if (
          amountInCurrentCurrency !== 0 &&
          amountInCurrentCurrency !== undefined
        ) {
          console.error("[GAMERU][BALANCE] Ignored invalid addBalance amount:", {
            amountInCurrentCurrency,
            currency,
          });
        }
        return;
      }
      const rate = currencyInfo.rateFromRub;
      if (!Number.isFinite(rate) || rate <= 0) return;

      const rubDelta = Number((amountInCurrentCurrency / rate).toFixed(2));
      if (!Number.isFinite(rubDelta) || rubDelta <= 0) return;

      localMutationVersionRef.current += 1;
      pendingBalanceDeltaRubRef.current = Number(
        (pendingBalanceDeltaRubRef.current + rubDelta).toFixed(2)
      );
      safeSetBalanceRub(
        (prev) => {
          const nextRub = Number((prev + rubDelta).toFixed(2));
          // If wagering an active FS package, enforce maxTotalWinUsd ceiling ($20 for 20 FS, $30 for 50 FS)
          if (promoFs && promoFs.status === "wagering") {
            const maxRubCap = promoFs.maxTotalWinUsd / CURRENCIES.USD.rateFromRub;
            return Number(Math.min(nextRub, maxRubCap).toFixed(2));
          }
          return nextRub;
        },
        "addBalance_win",
        { winAmount: amountInCurrentCurrency, currency }
      );
    },
    [currency, currencyInfo.rateFromRub, promoFs, safeSetBalanceRub]
  );

  const exchangePoints = useCallback(() => {
    if (isAccountBlocked) {
      return { ok: false, error: "Аккаунт ограничен администратором." };
    }
    if (points < POINTS_TARGET) {
      const remaining = POINTS_TARGET - points;
      return {
        ok: false,
        error: `Для обмена необходимо минимум ${POINTS_TARGET} point. Накопите ещё ${remaining} point.`,
      };
    }

    // 1200 point = 8.00 USD converted cleanly into the user's selected currency
    const credited = Number(
      (
        (POINTS_REWARD_USD / CURRENCIES.USD.rateFromRub) *
        currencyInfo.rateFromRub
      ).toFixed(2)
    );

    setPoints((prev) => Math.max(0, prev - POINTS_TARGET));
    addBalance(credited);

    // Mandatory 100% turnover (wager) on converted point balance before withdrawal
    setWagerState((prev) => {
      if (prev.currency === currency && prev.depositTotal > 0) {
        const nextTotal = Number((prev.depositTotal + credited).toFixed(2));
        return {
          ...prev,
          depositTotal: nextTotal,
          requiredTurnover: nextTotal,
        };
      }
      return {
        depositTotal: credited,
        requiredTurnover: credited,
        wageredAmount: 0,
        currency,
      };
    });

    if (wagerState.depositTotal <= 0) {
      setDepositCurrencyState(currency);
    }

    return {
      ok: true,
      credited,
      currency,
      symbol: currencyInfo.symbol,
    };
  }, [
    isAccountBlocked,
    points,
    currency,
    currencyInfo.rateFromRub,
    currencyInfo.symbol,
    addBalance,
    wagerState.depositTotal,
  ]);

  const grantPromoFreeSpins = useCallback(
    (spins: number, sourceLabel = "Колесо фортуны") => {
      if (spins <= 0) return;
      const is20Tier = spins <= 20;
      const wagerMultiplier = is20Tier ? 15 : 30;
      const maxPostWagerUsd = is20Tier ? 5 : 10;
      const maxTotalWinUsd = is20Tier ? 20 : 30;
      const nowStr = new Date().toLocaleTimeString("ru-RU", {
        hour: "2-digit",
        minute: "2-digit",
      });

      setPromoFs({
        id: `pfs-${Date.now()}`,
        packageSpins: spins,
        remainingSpins: spins,
        status: "spinning",
        wagerMultiplier,
        maxPostWagerUsd,
        maxTotalWinUsd,
        fsRawWinUsd: 0,
        wagerRequiredUsd: 0,
        wagerCompletedUsd: 0,
        fsFundsLockedUsd: 0,
        sourceLabel,
      });

      setUserBonuses((prev) => [
        {
          id: `promo-fs-${Date.now()}`,
          title: `${sourceLabel}: +${spins} FS (FRUIT BLAZE DELUXE)`,
          description: `Доступно только в слоте FRUIT BLAZE DELUXE. Вейджер выигрыша: ${wagerMultiplier}x • Макс. после вейджера: $${maxPostWagerUsd} • Макс. лимит: $${maxTotalWinUsd}. Покупка бонуса (100x) за FS-выигрыш запрещена.`,
          badge: `${spins} FS • ${wagerMultiplier}x`,
          freeSpins: spins,
          source: "wheel",
          createdAt: `Сегодня, ${nowStr}`,
        },
        ...prev,
      ]);
    },
    []
  );

  const recordPromoFsSpin = useCallback(
    (winInCurrentCurrency: number) => {
      if (!promoFs || promoFs.status !== "spinning" || promoFs.remainingSpins <= 0) {
        return {
          finished: false,
          creditedUsd: 0,
          wagerRequiredUsd: 0,
          wagerMultiplier: 15,
        };
      }

      const rubWin = winInCurrentCurrency / currencyInfo.rateFromRub;
      const winUsd = Number((rubWin * CURRENCIES.USD.rateFromRub).toFixed(2));
      const nextRawUsd = Math.min(
        promoFs.maxTotalWinUsd,
        Number((promoFs.fsRawWinUsd + Math.max(0, winUsd)).toFixed(2))
      );
      const nextRemaining = Math.max(0, promoFs.remainingSpins - 1);

      if (nextRemaining === 0) {
        // FS spins finished: credit capped FS win to balance (locked as FS funds for wagering)
        const cappedCreditUsd = Math.min(promoFs.maxTotalWinUsd, nextRawUsd);
        const wagerRequiredUsd = Number(
          (cappedCreditUsd * promoFs.wagerMultiplier).toFixed(2)
        );
        if (cappedCreditUsd > 0) {
          const creditInCurrent = Number(
            (
              (cappedCreditUsd / CURRENCIES.USD.rateFromRub) *
              currencyInfo.rateFromRub
            ).toFixed(2)
          );
          addBalance(creditInCurrent);
        }

        setPromoFs({
          ...promoFs,
          remainingSpins: 0,
          fsRawWinUsd: cappedCreditUsd,
          status: cappedCreditUsd > 0 ? "wagering" : "completed",
          wagerRequiredUsd,
          wagerCompletedUsd: 0,
          fsFundsLockedUsd: cappedCreditUsd,
        });

        return {
          finished: true,
          creditedUsd: cappedCreditUsd,
          wagerRequiredUsd,
          wagerMultiplier: promoFs.wagerMultiplier,
        };
      }

      setPromoFs({
        ...promoFs,
        remainingSpins: nextRemaining,
        fsRawWinUsd: nextRawUsd,
      });

      return {
        finished: false,
        creditedUsd: nextRawUsd,
        wagerRequiredUsd: 0,
        wagerMultiplier: promoFs.wagerMultiplier,
      };
    },
    [promoFs, currencyInfo.rateFromRub, addBalance]
  );

  const canUseBonusBuy = useCallback(
    (costInCurrentCurrency: number) => {
      if (!promoFs) return { ok: true };
      if (promoFs.status === "spinning" || promoFs.status === "wagering") {
        return {
          ok: false,
          reason:
            "Покупка бонуса (100x) недоступна во время активного пакета фриспинов (FS) и отыгрыша его вейджера.",
        };
      }
      if (promoFs.fsFundsLockedUsd > 0) {
        const lockedInCurrent = Number(
          (
            (promoFs.fsFundsLockedUsd / CURRENCIES.USD.rateFromRub) *
            currencyInfo.rateFromRub
          ).toFixed(2)
        );
        const nonFsBalance = Math.max(0, Number((balance - lockedInCurrent).toFixed(2)));
        if (nonFsBalance < costInCurrentCurrency) {
          return {
            ok: false,
            reason:
              "Покупка бонуса (100x) за средства, выигранные с фриспинов (FS), запрещена правилами платформы.",
          };
        }
      }
      return { ok: true };
    },
    [promoFs, balance, currencyInfo.rateFromRub]
  );

  const awardWheelPrize = useCallback(
    (prize: { type: "points" | "fs" | "usd" | "btc"; amount: number; label: string }) => {
      if (isAccountBlocked) {
        return { ok: false, error: "Аккаунт ограничен администратором." };
      }

      if (prize.type === "points") {
        // Award won points + 1 bonus spin point
        setPoints((prev) => prev + prize.amount + 1);
        return { ok: true, creditedAmount: prize.amount };
      }

      if (prize.type === "fs") {
        grantPromoFreeSpins(prize.amount, "Колесо фортуны");
        // +1 point for winning spin
        setPoints((prev) => prev + 1);
        return { ok: true, creditedAmount: prize.amount };
      }

      // Cash prize in USD (or BTC converted to USD at current market rate)
      const BTC_USD_RATE = 95000;
      const usdAmount = prize.type === "btc" ? prize.amount * BTC_USD_RATE : prize.amount;
      const credited = Number(
        ((usdAmount / CURRENCIES.USD.rateFromRub) * currencyInfo.rateFromRub).toFixed(2)
      );

      addBalance(credited);

      // Mandatory 100% turnover (wager) on credited wheel cash bonus
      setWagerState((prev) => {
        if (prev.currency === currency && prev.depositTotal > 0) {
          const nextTotal = Number((prev.depositTotal + credited).toFixed(2));
          return {
            ...prev,
            depositTotal: nextTotal,
            requiredTurnover: nextTotal,
          };
        }
        return {
          depositTotal: credited,
          requiredTurnover: credited,
          wageredAmount: 0,
          currency,
        };
      });

      if (wagerState.depositTotal <= 0) {
        setDepositCurrencyState(currency);
      }

      // +1 point for winning spin
      setPoints((prev) => prev + 1);

      return {
        ok: true,
        creditedAmount: credited,
        currency,
        symbol: currencyInfo.symbol,
      };
    },
    [
      isAccountBlocked,
      currency,
      currencyInfo.rateFromRub,
      currencyInfo.symbol,
      addBalance,
      wagerState.depositTotal,
      grantPromoFreeSpins,
    ]
  );

  const deductBalance = useCallback(
    (amountInCurrentCurrency: number, source: "bet" | "withdraw" = "bet") => {
      if (isAccountBlocked) return false;
      if (
        typeof amountInCurrentCurrency !== "number" ||
        !Number.isFinite(amountInCurrentCurrency) ||
        amountInCurrentCurrency <= 0
      ) {
        console.error("[GAMERU][BALANCE] Blocked invalid deductBalance amount:", {
          amountInCurrentCurrency,
          source,
          currency,
        });
        return false;
      }

      const rate = currencyInfo.rateFromRub;
      if (!Number.isFinite(rate) || rate <= 0) return false;

      const latestBalanceInCurrency = Number(
        (balanceRubRef.current * rate).toFixed(2)
      );
      if (latestBalanceInCurrency + 0.001 < amountInCurrentCurrency) {
        return false;
      }

      const rubDelta = Number((amountInCurrentCurrency / rate).toFixed(2));
      if (!Number.isFinite(rubDelta) || rubDelta <= 0) return false;

      localMutationVersionRef.current += 1;
      pendingBalanceDeltaRubRef.current = Number(
        (pendingBalanceDeltaRubRef.current - rubDelta).toFixed(2)
      );
      safeSetBalanceRub(
        (prev) => Number(Math.max(0, prev - rubDelta).toFixed(2)),
        `deductBalance_${source}`,
        { betAmount: amountInCurrentCurrency, currency }
      );

      // Count real slot bets toward 100% deposit turnover AND active FS wager (15x / 30x)
      if (source === "bet") {
        const now = Date.now();
        if (now - lastBetTsRef.current >= 150) {
          lastBetTsRef.current = now;
          setWagerState((prev) => {
            if (prev.depositTotal <= 0) return prev;
            const targetRate = CURRENCIES[prev.currency].rateFromRub;
            const betInDepositCurrency =
              currency === prev.currency
                ? amountInCurrentCurrency
                : Number((rubDelta * targetRate).toFixed(2));
            return {
              ...prev,
              wageredAmount: Number((prev.wageredAmount + betInDepositCurrency).toFixed(2)),
            };
          });

          // Advance FS wager (15x for 20 FS / 30x for 50 FS) and enforce post-wager cap ($5 / $10) & max total cap ($20 / $30)
          const betUsd = Number((rubDelta * CURRENCIES.USD.rateFromRub).toFixed(2));
          setPromoFs((prev) => {
            if (!prev || prev.status !== "wagering") return prev;
            const nextCompleted = Number((prev.wagerCompletedUsd + betUsd).toFixed(2));
            if (nextCompleted >= prev.wagerRequiredUsd) {
              // Enforce post-wager conversion ceiling ($5 for 20 FS, $10 for 50 FS)
              const excessUsd = Math.max(
                0,
                Number((prev.fsFundsLockedUsd - prev.maxPostWagerUsd).toFixed(2))
              );
              if (excessUsd > 0) {
                const excessRub = excessUsd / CURRENCIES.USD.rateFromRub;
                safeSetBalanceRub(
                  (b) => Number(Math.max(0, b - excessRub).toFixed(2)),
                  "promo_fs_cap"
                );
              }
              return {
                ...prev,
                status: "completed",
                wagerCompletedUsd: prev.wagerRequiredUsd,
                fsFundsLockedUsd: Math.min(prev.fsFundsLockedUsd, prev.maxPostWagerUsd),
              };
            }
            return {
              ...prev,
              wagerCompletedUsd: nextCompleted,
            };
          });
        }
      }
      return true;
    },
    [currency, currencyInfo.rateFromRub, isAccountBlocked, safeSetBalanceRub]
  );

  const remainingTurnover = useMemo(
    () =>
      Math.max(
        0,
        Number((wagerState.requiredTurnover - wagerState.wageredAmount).toFixed(2))
      ),
    [wagerState.requiredTurnover, wagerState.wageredAmount]
  );

  const isTurnoverMet = useMemo(
    () => wagerState.depositTotal <= 0 || remainingTurnover <= 0.001,
    [wagerState.depositTotal, remainingTurnover]
  );

  const minWithdrawByDeposit = useMemo(
    () =>
      wagerState.depositTotal > 0
        ? Number((wagerState.depositTotal * 1.7).toFixed(2))
        : null,
    [wagerState.depositTotal]
  );

  const login = useCallback(
    (identifier: string, password: string) => {
      const cleanId = identifier.trim();
      if (!cleanId || !password.trim()) {
        return { ok: false, error: "Пожалуйста, заполните все поля." };
      }

      const found = accounts.find(
        (acc) =>
          acc.email.toLowerCase() === cleanId.toLowerCase() ||
          acc.username.toLowerCase() === cleanId.toLowerCase()
      );

      if (found) {
        if (found.password !== password) {
          return { ok: false, error: "Неверный пароль. Попробуйте снова." };
        }
        serverAccountLoadedRef.current = null;
        lastServerUpdatedAtRef.current = 0;
        pendingBalanceDeltaRubRef.current = 0;
        const resolvedId = found.id || generateUserId();
        setUser((prev) => ({
          ...prev,
          id: resolvedId,
          isLoggedIn: true,
          username: found.username,
          email: found.email,
        }));
        return { ok: true };
      }

      const derivedName = cleanId.includes("@") ? cleanId.split("@")[0] : cleanId;
      const derivedEmail = cleanId.includes("@") ? cleanId : `${cleanId}@gameru.ru`;
      serverAccountLoadedRef.current = null;
      lastServerUpdatedAtRef.current = 0;
      pendingBalanceDeltaRubRef.current = 0;
      const freshId = generateUserId();
      setUser((prev) => ({
        ...prev,
        id: freshId,
        isLoggedIn: true,
        username: derivedName,
        email: derivedEmail,
      }));
      return { ok: true };
    },
    [accounts]
  );

  const register = useCallback(
    (username: string, email: string, password: string) => {
      const cleanUser = username.trim();
      const cleanEmail = email.trim();

      if (cleanUser.length < 3) {
        return { ok: false, error: "Имя пользователя должно содержать минимум 3 символа." };
      }
      if (!cleanEmail.includes("@")) {
        return { ok: false, error: "Введите корректный адрес электронной почты." };
      }
      if (password.length < 8) {
        return { ok: false, error: "Пароль должен содержать минимум 8 символов." };
      }

      const exists = accounts.some(
        (acc) =>
          acc.email.toLowerCase() === cleanEmail.toLowerCase() ||
          acc.username.toLowerCase() === cleanUser.toLowerCase()
      );
      if (exists) {
        return {
          ok: false,
          error: "Пользователь с таким именем или email уже зарегистрирован.",
        };
      }

      const newUserId = generateUserId();
      const newAcc: RegisteredAccount = {
        id: newUserId,
        username: cleanUser,
        email: cleanEmail,
        password,
      };
      setAccounts((prev) => [...prev, newAcc]);
      safeSetBalanceRub(0, "register_new_account");
      setTransactions([]);
      setNotifications(DEFAULT_NOTIFICATIONS.map((item) => ({ ...item })));
      setWagerState({ ...DEFAULT_WAGER_STATE, currency });
      setConfirmedDepositsCount(0);
      setUserBonuses([]);
      setPoints(0);
      setUser({
        id: newUserId,
        isLoggedIn: true,
        username: cleanUser,
        email: cleanEmail,
        vipLevel: "GOLD VIP",
        totalSpins: 0,
        totalWonRub: 0,
      });

      // Notify Telegram Admin Bot about new registration
      fetch("/api/events/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "registration",
          eventId: `reg-${Date.now()}-${newUserId}`,
          userId: newUserId,
          username: cleanUser,
          email: cleanEmail,
          currency,
        }),
      }).catch(() => {
        // non-blocking
      });

      return { ok: true };
    },
    [accounts, currency]
  );

  // Handle verified OAuth / OpenID callback return from /api/auth/callback/[provider]
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("auth_verified") !== "1") return;

    const provider = params.get("provider") as SocialAuthProvider | null;
    const name = (params.get("name") ?? "").trim();
    const email = (params.get("email") ?? "").trim();
    const extId = (params.get("ext_id") ?? "").trim();

    if (!provider || !name || !email) return;

    // Clean callback params from URL immediately
    window.history.replaceState({}, "", window.location.pathname);

    setAccounts((prev) => {
      const existing = prev.find(
        (acc) =>
          acc.email.toLowerCase() === email.toLowerCase() ||
          (acc.provider === provider && acc.id === extId)
      );

      if (existing) {
        const resolvedId = existing.id || extId || generateUserId();
        setUser({
          id: resolvedId,
          isLoggedIn: true,
          username: existing.username,
          email: existing.email,
          vipLevel: "GOLD VIP",
          totalSpins: 0,
          totalWonRub: 0,
        });
        return prev;
      }

      const newUserId = extId || generateUserId();
      const newAcc: RegisteredAccount = {
        id: newUserId,
        username: name,
        email,
        password: generateStrongInternalPassword(),
        provider,
      };

      safeSetBalanceRub(0, "oauth_new_account");
      setTransactions([]);
      setNotifications(DEFAULT_NOTIFICATIONS.map((item) => ({ ...item })));
      setUser({
        id: newUserId,
        isLoggedIn: true,
        username: name,
        email,
        vipLevel: "GOLD VIP",
        totalSpins: 0,
        totalWonRub: 0,
      });

      fetch("/api/events/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "registration",
          eventId: `reg-${provider}-${Date.now()}-${newUserId}`,
          userId: newUserId,
          username: name,
          email,
          currency,
        }),
      }).catch(() => {
        // non-blocking
      });

      return [...prev, newAcc];
    });
  }, [currency]);

  // Sync admin actions (balance adjustments, withdrawal statuses, account block) — only for authenticated users
  useEffect(() => {
    if (!user.isLoggedIn) {
      setIsAccountBlocked(false);
      setAccountBlockReason(null);
      return;
    }

    let active = true;
    const syncAdminState = async () => {
      // Snapshot local mutation version BEFORE GET so any spin/bet/win during GET invalidates stale balance
      const reqMutationVersion = localMutationVersionRef.current;
      try {
        const res = await fetch(
          `/api/user/sync?userId=${encodeURIComponent(
            user.id
          )}&username=${encodeURIComponent(
            user.username
          )}&email=${encodeURIComponent(user.email || "")}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          ok?: boolean;
          isBlocked?: boolean;
          blockReason?: string | null;
          account?: {
            id: string;
            username: string;
            email: string;
            currency: CurrencyCode;
            depositCurrency: CurrencyCode;
            balanceRub: number;
            points: number;
            wheelLastSpinTs: number;
            confirmedDepositsCount: number;
            wagerState?: WagerState;
            userBonuses?: UserBonusItem[];
            promoFs?: PromoFreeSpinsState | null;
            updatedAt?: number;
          } | null;
          promoFs?: PromoFreeSpinsState | null;
          adjustments?: {
            delta: number;
            currency: CurrencyCode;
            resetToZero?: boolean;
          }[];
          pointAdjustments?: {
            delta: number;
          }[];
          notices?: {
            title: string;
            message: string;
            status: "success" | "processing" | "info";
            badgeText: string;
          }[];
          txStatusUpdates?: {
            txId: string;
            status: string;
            amount?: number;
            currency?: CurrencyCode;
            type?: "deposit" | "withdraw";
          }[];
        };
        if (!data.ok || !active) return;

        setIsAccountBlocked(Boolean(data.isBlocked));
        setAccountBlockReason(data.blockReason ?? null);

        // Real-time hydration & cross-device sync from persistent DB (PC <-> Mobile)
        const srv = data.account;
        const isFirstLoad = serverAccountLoadedRef.current !== user.id;
        const srvUpdatedAt = Number(srv?.updatedAt) || 0;
        // STRICT '>' check: identical timestamp must NEVER re-apply stale state!
        const hasStrictlyNewerServerState =
          Boolean(srv) && srvUpdatedAt > lastServerUpdatedAtRef.current;

        if (srv && (isFirstLoad || hasStrictlyNewerServerState)) {
          suppressNextPostRef.current = true;
          lastServerUpdatedAtRef.current = Math.max(
            lastServerUpdatedAtRef.current,
            srvUpdatedAt || Date.now()
          );

          // Unify permanent user_id across devices (Mobile <-> PC)
          if (srv.id && srv.id !== user.id) {
            setUser((prev) => ({ ...prev, id: srv.id }));
            setAccounts((prev) =>
              prev.map((a) =>
                a.username.toLowerCase() === user.username.toLowerCase() ||
                (user.email && a.email.toLowerCase() === user.email.toLowerCase())
                  ? { ...a, id: srv.id }
                  : a
              )
            );
            serverAccountLoadedRef.current = srv.id;
          } else {
            serverAccountLoadedRef.current = user.id;
          }

          // Authoritative DB balance sync:
          // ONLY apply if NO local spin/bet/win happened during GET AND NO POST is in flight!
          const isCleanForServerBalance =
            reqMutationVersion === localMutationVersionRef.current &&
            inFlightPostCountRef.current === 0 &&
            pendingBalanceDeltaRubRef.current === 0;

          if (
            isCleanForServerBalance &&
            typeof srv.balanceRub === "number" &&
            Number.isFinite(srv.balanceRub) &&
            srv.balanceRub >= 0
          ) {
            // Never let an unexpected 0 from GET wipe a positive local balance (explicit zero-reset arrives via data.adjustments)
            if (srv.balanceRub === 0 && balanceRubRef.current > 0) {
              console.warn(
                "[GAMERU][BALANCE] Ignored unexpected 0 balance from GET sync:",
                {
                  localRub: balanceRubRef.current,
                  srvUpdatedAt,
                  isFirstLoad,
                }
              );
            } else if (isFirstLoad) {
              if (srv.balanceRub > 0) {
                safeSetBalanceRub(srv.balanceRub, "get_first_load", {
                  srvUpdatedAt,
                });
              }
            } else if (hasStrictlyNewerServerState) {
              safeSetBalanceRub(srv.balanceRub, "get_newer_server_state", {
                srvUpdatedAt,
              });
            }
          }

          if (srv.currency && srv.currency in CURRENCIES) {
            setCurrencyState(srv.currency);
          }
          if (srv.depositCurrency && srv.depositCurrency in CURRENCIES) {
            setDepositCurrencyState(srv.depositCurrency);
          }
          if (typeof srv.points === "number" && Number.isFinite(srv.points)) {
            setPoints((prev) => (isFirstLoad ? Math.max(prev, srv.points) : srv.points));
          }
          if (typeof srv.wheelLastSpinTs === "number" && srv.wheelLastSpinTs > 0) {
            setWheelLastSpinTsState((prev) => Math.max(prev, srv.wheelLastSpinTs));
          }
          if (typeof srv.confirmedDepositsCount === "number" && srv.confirmedDepositsCount > 0) {
            setConfirmedDepositsCount((prev) => Math.max(prev, srv.confirmedDepositsCount));
          }
          if (srv.wagerState && srv.wagerState.depositTotal > 0) {
            setWagerState(srv.wagerState);
          }
          if (Array.isArray(srv.userBonuses) && srv.userBonuses.length > 0) {
            setUserBonuses(srv.userBonuses);
          }
          if (srv.promoFs !== undefined) {
            setPromoFs(srv.promoFs);
          }
        } else if (isFirstLoad) {
          serverAccountLoadedRef.current = user.id;
        }

        // Restore server-persisted FS package if local state is empty (e.g. after re-login or reload)
        if (data.promoFs && data.promoFs.status !== "completed") {
          setPromoFs((prev) => prev ?? data.promoFs ?? null);
        }

        if (Array.isArray(data.txStatusUpdates) && data.txStatusUpdates.length > 0) {
          setTransactions((prev) =>
            prev.map((tx) => {
              const upd = data.txStatusUpdates!.find((u) => u.txId === tx.id);
              return upd ? { ...tx, status: upd.status } : tx;
            })
          );
          for (const upd of data.txStatusUpdates) {
            if (
              upd.type === "deposit" &&
              upd.status === "Подтверждено" &&
              upd.currency
            ) {
              setDepositCurrencyState(upd.currency);
              if (typeof upd.amount === "number" && upd.amount > 0) {
                const depAmt = Number(upd.amount.toFixed(2));
                const depCur = upd.currency;
                setWagerState((prev) => {
                  if (prev.currency === depCur && prev.depositTotal > 0) {
                    const nextDepositTotal = Number((prev.depositTotal + depAmt).toFixed(2));
                    return {
                      ...prev,
                      depositTotal: nextDepositTotal,
                      requiredTurnover: nextDepositTotal,
                    };
                  }
                  return {
                    depositTotal: depAmt,
                    requiredTurnover: depAmt,
                    wageredAmount: 0,
                    currency: depCur,
                  };
                });

                // Advance confirmed deposit stage (1st -> 2nd -> 3rd) and grant stage bonus + FS
                setConfirmedDepositsCount((prevCount) => {
                  const stageDef = DEPOSIT_BONUS_STAGES[prevCount];
                  if (stageDef) {
                    const bonusAmt = Number(
                      ((depAmt * stageDef.percent) / 100).toFixed(2)
                    );
                    const nowStr = new Date().toLocaleString("ru-RU", {
                      day: "2-digit",
                      month: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    setUserBonuses((prevBonuses) => [
                      {
                        id: `bonus-stage-${stageDef.stage}-${Date.now()}`,
                        title: `Получен бонус (${stageDef.badge}): +${stageDef.percent}% + ${stageDef.freeSpins} FS`,
                        description: `Начислено к депозиту ${depAmt.toLocaleString("ru-RU", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })} ${depCur}: бонус +${bonusAmt.toLocaleString("ru-RU", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })} ${depCur} и ${stageDef.freeSpins} бесплатных вращений.`,
                        badge: `${stageDef.freeSpins} FS`,
                        freeSpins: stageDef.freeSpins,
                        bonusAmount: bonusAmt,
                        currency: depCur,
                        source: "deposit_stage",
                        createdAt: nowStr,
                      },
                      ...prevBonuses,
                    ]);
                  }
                  return prevCount + 1;
                });
              }
            }
          }
        }

        if (Array.isArray(data.adjustments) && data.adjustments.length > 0) {
          let hasZeroReset = false;
          let totalRubDelta = 0;
          for (const adj of data.adjustments) {
            if (adj.resetToZero) {
              hasZeroReset = true;
              totalRubDelta = 0;
            } else {
              const rate = CURRENCIES[adj.currency]?.rateFromRub ?? 1;
              totalRubDelta += adj.delta / rate;
            }
          }
          if (hasZeroReset) {
            localMutationVersionRef.current += 1;
            safeSetBalanceRub(
              Math.max(0, Number(totalRubDelta.toFixed(2))),
              "admin_reset_to_zero"
            );
            setWagerState({ ...DEFAULT_WAGER_STATE, currency });
          } else if (totalRubDelta !== 0) {
            localMutationVersionRef.current += 1;
            safeSetBalanceRub(
              (prev) => Math.max(0, Number((prev + totalRubDelta).toFixed(2))),
              "admin_adjustment",
              { totalRubDelta }
            );
          }
        }

        // Silent admin point adjustments (NO user notification created)
        if (
          Array.isArray(data.pointAdjustments) &&
          data.pointAdjustments.length > 0
        ) {
          const totalPointDelta = data.pointAdjustments.reduce(
            (sum, p) => sum + (Number(p.delta) || 0),
            0
          );
          if (totalPointDelta !== 0) {
            setPoints((prev) => Math.max(0, prev + totalPointDelta));
          }
        }

        if (Array.isArray(data.notices) && data.notices.length > 0) {
          for (const n of data.notices) {
            addNotification({
              category: "finance",
              title: n.title,
              message: n.message,
              status: n.status,
              badgeText: n.badgeText,
              actionLabel: "Открыть кассу",
              actionType: "deposit",
            });
          }
        }
      } catch {
        // ignore network errors during background sync
      }
    };

    syncAdminState();
    const timer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        syncAdminState();
      }
    }, 3000);

    const handleFocusOrVisible = () => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        syncAdminState();
      }
    };
    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [user.isLoggedIn, user.id, user.username, user.email, pathname, addNotification]);

  const logout = useCallback(() => {
    serverAccountLoadedRef.current = null;
    lastServerUpdatedAtRef.current = 0;
    pendingBalanceDeltaRubRef.current = 0;
    suppressNextPostRef.current = false;
    setUser({ ...DEFAULT_USER });
    safeSetBalanceRub(0, "logout");
    setTransactions([]);
    setNotifications(DEFAULT_NOTIFICATIONS.map((item) => ({ ...item })));
    setDepositCurrencyState("RUB");
    setWagerState({ ...DEFAULT_WAGER_STATE });
    setConfirmedDepositsCount(0);
    setUserBonuses([]);
    setPoints(0);
    setWheelLastSpinTsState(0);
    setIsAccountBlocked(false);
    setAccountBlockReason(null);
    setProfileModalOpen(false);
    setDepositModalOpen(false);
    setNotificationsOpen(false);

    try {
      localStorage.removeItem(STORAGE_KEY_USER);
      localStorage.removeItem(STORAGE_KEY_BALANCE_RUB);
      localStorage.removeItem(STORAGE_KEY_TRANSACTIONS);
      localStorage.removeItem(STORAGE_KEY_NOTIFICATIONS);
      localStorage.removeItem(STORAGE_KEY_DEPOSIT_CURRENCY);
      localStorage.removeItem(STORAGE_KEY_WAGER);
      localStorage.removeItem(STORAGE_KEY_CONFIRMED_DEPOSITS);
      localStorage.removeItem(STORAGE_KEY_USER_BONUSES);
      localStorage.removeItem(STORAGE_KEY_POINTS);
      sessionStorage.clear();
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateAvatar = useCallback((dataUrl: string) => {
    setUser((prev) => ({
      ...prev,
      avatarUrl: dataUrl,
    }));
  }, []);

  const updateProfile = useCallback(
    (payload: {
      username: string;
      email: string;
      phone?: string;
      birthDate?: string;
      country?: string;
    }) => {
      const cleanUser = payload.username.trim();
      const cleanEmail = payload.email.trim();
      if (cleanUser.length < 3) {
        return { ok: false, error: "Имя пользователя должно содержать минимум 3 символа." };
      }
      if (!cleanEmail.includes("@")) {
        return { ok: false, error: "Введите корректный адрес электронной почты." };
      }
      setUser((prev) => ({
        ...prev,
        username: cleanUser,
        email: cleanEmail,
        phone: payload.phone?.trim() ?? prev.phone,
        birthDate: payload.birthDate ?? prev.birthDate,
        country: payload.country ?? prev.country,
        emailVerified: true,
      }));
      return { ok: true };
    },
    []
  );

  const changePassword = useCallback(
    (currentPassword: string, newPassword: string) => {
      if (!currentPassword.trim()) {
        return { ok: false, error: "Введите текущий пароль." };
      }
      if (newPassword.length < 8) {
        return { ok: false, error: "Новый пароль должен содержать минимум 8 символов." };
      }
      if (!/\d/.test(newPassword)) {
        return { ok: false, error: "Новый пароль должен содержать хотя бы 1 цифру." };
      }
      if (!/[A-ZА-ЯЁ]/.test(newPassword) || !/[a-zа-яё]/.test(newPassword)) {
        return {
          ok: false,
          error: "Новый пароль должен содержать заглавные и строчные буквы.",
        };
      }
      if (
        newPassword === currentPassword ||
        newPassword.toLowerCase() === currentPassword.toLowerCase()
      ) {
        return {
          ok: false,
          error: "Новый пароль должен отличаться от текущего пароля.",
        };
      }

      const accIdx = accounts.findIndex(
        (a) =>
          (user.email && a.email.toLowerCase() === user.email.toLowerCase()) ||
          a.username.toLowerCase() === user.username.toLowerCase()
      );

      if (accIdx !== -1) {
        if (accounts[accIdx].password !== currentPassword) {
          return { ok: false, error: "Текущий пароль указан неверно." };
        }
        setAccounts((prev) =>
          prev.map((a, idx) =>
            idx === accIdx ? { ...a, password: newPassword } : a
          )
        );
      }

      return { ok: true };
    },
    [accounts, user.email, user.username]
  );

  const openCashier = useCallback((tab: CashierTab = "deposit") => {
    setCashierTab(tab);
    setDepositModalOpen(true);
  }, []);

  const recordSpinStats = useCallback(
    (wonAmountInCurrentCurrency: number, gameTitle?: string, gameSlug?: string) => {
      const wonRub = wonAmountInCurrentCurrency / currencyInfo.rateFromRub;
      setUser((prev) => ({
        ...prev,
        totalSpins: prev.totalSpins + 1,
        totalWonRub: Number((prev.totalWonRub + wonRub).toFixed(2)),
      }));

      if (wonAmountInCurrentCurrency > 0) {
        // +1 point per winning spin
        setPoints((prev) => prev + 1);
      }

      if (wonAmountInCurrentCurrency > 0 && gameTitle && gameSlug) {
        const playerWinner: TopWinner = {
          id: `you-${Date.now()}`,
          nickname: user.isLoggedIn ? user.username : "Вы (Гость)",
          gameTitle,
          gameSlug,
          amount: Number(wonRub.toFixed(2)),
          timeAgo: "только что",
          avatarBg: "from-amber-400 via-yellow-300 to-sky-400",
          isUser: true,
        };
        setWinners((prev) => [playerWinner, ...prev.slice(0, 14)]);
      }
    },
    [currencyInfo.rateFromRub, user.isLoggedIn, user.username]
  );

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  return (
    <CasinoContext.Provider
      value={{
        currency,
        setCurrency,
        depositCurrency,
        setDepositCurrency,
        wagerState,
        remainingTurnover,
        isTurnoverMet,
        minWithdrawByDeposit,
        confirmedDepositsCount,
        activeDepositBonusStage,
        userBonuses,
        points,
        wheelLastSpinTs,
        setWheelLastSpinTs,
        exchangePoints,
        awardWheelPrize,
        promoFs,
        grantPromoFreeSpins,
        recordPromoFsSpin,
        canUseBonusBuy,
        currencyInfo,
        balance,
        formatMoney,
        convertFromRub,
        addBalance,
        deductBalance,
        user,
        isAccountBlocked,
        accountBlockReason,
        login,
        register,
        logout,
        updateAvatar,
        updateProfile,
        changePassword,
        recordSpinStats,
        searchQuery,
        setSearchQuery,
        searchActive,
        setSearchActive,
        activeNav,
        setActiveNav,
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
        winners,
        transactions,
        addTransaction,
        depositModalOpen,
        setDepositModalOpen,
        cashierTab,
        setCashierTab,
        openCashier,
        profileModalOpen,
        setProfileModalOpen,
        authModalOpen,
        setAuthModalOpen,
        notifications,
        unreadNotificationsCount,
        notificationsOpen,
        setNotificationsOpen,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
      }}
    >
      {children}
    </CasinoContext.Provider>
  );
}

export function useCasino() {
  const ctx = useContext(CasinoContext);
  if (!ctx) {
    throw new Error("useCasino must be used inside CasinoProvider");
  }
  return ctx;
}
