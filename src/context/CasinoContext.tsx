"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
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
    rateFromRub: 0.011,
    betSteps: [0.5, 1, 2, 5, 10, 25, 50, 100],
    depositPresets: [10, 25, 50, 100, 250, 500],
  },
  AZN: {
    code: "AZN",
    symbol: "₼",
    name: "Азербайджанский манат",
    rateFromRub: 0.0187,
    betSteps: [0.5, 1, 2, 5, 10, 25, 50, 100],
    depositPresets: [20, 50, 100, 250, 500, 1000],
  },
};

export const CURRENCY_LIST: CurrencyMeta[] = [
  CURRENCIES.RUB,
  CURRENCIES.USD,
  CURRENCIES.AZN,
];

export interface RegisteredAccount {
  username: string;
  email: string;
  password: string;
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

interface UserProfile {
  isLoggedIn: boolean;
  username: string;
  email: string;
  vipLevel: string;
  totalSpins: number;
  totalWonRub: number;
}

interface CasinoContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  currencyInfo: CurrencyMeta;
  balance: number; // Balance in currently selected currency
  formatMoney: (amountInCurrentCurrency: number) => string;
  convertFromRub: (rubAmount: number) => number;
  addBalance: (amountInCurrentCurrency: number) => void;
  deductBalance: (amountInCurrentCurrency: number) => boolean;
  user: UserProfile;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  register: (
    username: string,
    email: string,
    password: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  recordSpinStats: (wonAmountInCurrentCurrency: number, gameTitle?: string, gameSlug?: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  winners: TopWinner[];
  transactions: TransactionRecord[];
  addTransaction: (tx: Omit<TransactionRecord, "id" | "createdAt">) => void;
  depositModalOpen: boolean;
  setDepositModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

const CasinoContext = createContext<CasinoContextValue | null>(null);

const STORAGE_KEY_BALANCE_RUB = "gameru_balance_rub_v3";
const STORAGE_KEY_CURRENCY = "gameru_currency_v3";
const STORAGE_KEY_USER = "gameru_user_profile_v3";
const STORAGE_KEY_ACCOUNTS = "gameru_registered_accounts";
const STORAGE_KEY_TRANSACTIONS = "gameru_transactions_v1";

const DEFAULT_BALANCE_RUB = 125000.0;

const DEFAULT_USER: UserProfile = {
  isLoggedIn: false,
  username: "Гость",
  email: "",
  vipLevel: "GOLD VIP",
  totalSpins: 0,
  totalWonRub: 0,
};

export function CasinoProvider({ children }: { children: React.ReactNode }) {
  const [balanceRub, setBalanceRub] = useState<number>(DEFAULT_BALANCE_RUB);
  const [currency, setCurrencyState] = useState<CurrencyCode>("RUB");
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNav, setActiveNav] = useState<NavSection>("SLOTS");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [winners, setWinners] = useState<TopWinner[]>(INITIAL_TOP_WINNERS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Hydrate persisted state from localStorage
  useEffect(() => {
    try {
      const savedBalance = localStorage.getItem(STORAGE_KEY_BALANCE_RUB);
      if (savedBalance !== null) {
        const parsed = parseFloat(savedBalance);
        if (!Number.isNaN(parsed) && parsed >= 0) {
          setBalanceRub(parsed);
        }
      }
      const savedCurrency = localStorage.getItem(STORAGE_KEY_CURRENCY) as CurrencyCode | null;
      if (savedCurrency && savedCurrency in CURRENCIES) {
        setCurrencyState(savedCurrency);
      }
      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
      const savedAccounts = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
      if (savedAccounts) {
        setAccounts(JSON.parse(savedAccounts));
      }
      const savedTx = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
      if (savedTx) {
        setTransactions(JSON.parse(savedTx));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BALANCE_RUB, balanceRub.toFixed(2));
    } catch {
      // ignore
    }
  }, [balanceRub]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_CURRENCY, currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(accounts));
    } catch {
      // ignore
    }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
    } catch {
      // ignore
    }
  }, [transactions]);

  const addTransaction = useCallback((tx: Omit<TransactionRecord, "id" | "createdAt">) => {
    const now = new Date();
    const createdAt = now.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    const record: TransactionRecord = {
      ...tx,
      id: `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt,
    };
    setTransactions((prev) => [record, ...prev.slice(0, 49)]);
  }, []);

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
      if (amountInCurrentCurrency <= 0) return;
      const rubDelta = amountInCurrentCurrency / currencyInfo.rateFromRub;
      setBalanceRub((prev) => Number((prev + rubDelta).toFixed(2)));
    },
    [currencyInfo.rateFromRub]
  );

  const deductBalance = useCallback(
    (amountInCurrentCurrency: number) => {
      if (amountInCurrentCurrency <= 0 || balance < amountInCurrentCurrency) return false;
      const rubDelta = amountInCurrentCurrency / currencyInfo.rateFromRub;
      setBalanceRub((prev) => Number(Math.max(0, prev - rubDelta).toFixed(2)));
      return true;
    },
    [balance, currencyInfo.rateFromRub]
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
        setUser((prev) => ({
          ...prev,
          isLoggedIn: true,
          username: found.username,
          email: found.email,
        }));
        return { ok: true };
      }

      const derivedName = cleanId.includes("@") ? cleanId.split("@")[0] : cleanId;
      const derivedEmail = cleanId.includes("@") ? cleanId : `${cleanId}@gameru.ru`;
      setUser((prev) => ({
        ...prev,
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
      if (password.length < 4) {
        return { ok: false, error: "Пароль должен содержать минимум 4 символа." };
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

      const newAcc: RegisteredAccount = {
        username: cleanUser,
        email: cleanEmail,
        password,
      };
      setAccounts((prev) => [...prev, newAcc]);
      setUser({
        isLoggedIn: true,
        username: cleanUser,
        email: cleanEmail,
        vipLevel: "GOLD VIP",
        totalSpins: 0,
        totalWonRub: 0,
      });
      return { ok: true };
    },
    [accounts]
  );

  const logout = useCallback(() => {
    setUser((prev) => ({
      ...prev,
      isLoggedIn: false,
    }));
  }, []);

  const recordSpinStats = useCallback(
    (wonAmountInCurrentCurrency: number, gameTitle?: string, gameSlug?: string) => {
      const wonRub = wonAmountInCurrentCurrency / currencyInfo.rateFromRub;
      setUser((prev) => ({
        ...prev,
        totalSpins: prev.totalSpins + 1,
        totalWonRub: Number((prev.totalWonRub + wonRub).toFixed(2)),
      }));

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
        currencyInfo,
        balance,
        formatMoney,
        convertFromRub,
        addBalance,
        deductBalance,
        user,
        login,
        register,
        logout,
        recordSpinStats,
        searchQuery,
        setSearchQuery,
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
        authModalOpen,
        setAuthModalOpen,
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
