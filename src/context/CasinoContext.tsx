"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  GAMES,
  INITIAL_TOP_WINNERS,
  SIMULATED_NICKNAMES,
  type TopWinner,
} from "@/data/games";

export type NavSection = "SLOTS" | "LIVE CASINO" | "PROMOTIONS";

export interface RegisteredAccount {
  username: string;
  email: string;
  password: string;
}

interface UserProfile {
  isLoggedIn: boolean;
  username: string;
  email: string;
  vipLevel: string;
  totalSpins: number;
  totalWon: number;
}

interface CasinoContextValue {
  balance: number;
  addBalance: (amount: number) => void;
  deductBalance: (amount: number) => boolean;
  user: UserProfile;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  register: (
    username: string,
    email: string,
    password: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  recordSpinStats: (wonAmount: number, gameTitle?: string, gameSlug?: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  winners: TopWinner[];
  depositModalOpen: boolean;
  setDepositModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
}

const CasinoContext = createContext<CasinoContextValue | null>(null);

const STORAGE_KEY_BALANCE = "gameru_balance_azn";
const STORAGE_KEY_USER = "gameru_user_profile_v2";
const STORAGE_KEY_ACCOUNTS = "gameru_registered_accounts";

const DEFAULT_USER: UserProfile = {
  isLoggedIn: false,
  username: "Qonaq",
  email: "",
  vipLevel: "GOLD VIP",
  totalSpins: 0,
  totalWon: 0,
};

export function CasinoProvider({ children }: { children: React.ReactNode }) {
  const [balance, setBalance] = useState<number>(1250.0);
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);
  const [accounts, setAccounts] = useState<RegisteredAccount[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNav, setActiveNav] = useState<NavSection>("SLOTS");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [winners, setWinners] = useState<TopWinner[]>(INITIAL_TOP_WINNERS);
  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Hydrate persisted state from localStorage
  useEffect(() => {
    try {
      const savedBalance = localStorage.getItem(STORAGE_KEY_BALANCE);
      if (savedBalance !== null) {
        const parsed = parseFloat(savedBalance);
        if (!Number.isNaN(parsed) && parsed >= 0) {
          setBalance(parsed);
        }
      }
      const savedUser = localStorage.getItem(STORAGE_KEY_USER);
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
      const savedAccounts = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
      if (savedAccounts) {
        setAccounts(JSON.parse(savedAccounts));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BALANCE, balance.toFixed(2));
    } catch {
      // ignore
    }
  }, [balance]);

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

  // Simulate live Top Winners feed updates every 9 seconds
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
      const amount = Number((Math.random() * 1450 + 65).toFixed(2));
      const newWinner: TopWinner = {
        id: `live-${Date.now()}`,
        nickname: randomNick,
        gameTitle: randomGame.title,
        gameSlug: randomGame.slug,
        amount,
        timeAgo: "indicə",
        avatarBg: avatars[Math.floor(Math.random() * avatars.length)],
      };
      setWinners((prev) => [newWinner, ...prev.slice(0, 14)]);
    }, 9000);

    return () => clearInterval(interval);
  }, []);

  const addBalance = useCallback((amount: number) => {
    if (amount <= 0) return;
    setBalance((prev) => Number((prev + amount).toFixed(2)));
  }, []);

  const deductBalance = useCallback(
    (amount: number) => {
      if (amount <= 0 || balance < amount) return false;
      setBalance((prev) => Number(Math.max(0, prev - amount).toFixed(2)));
      return true;
    },
    [balance]
  );

  const login = useCallback(
    (identifier: string, password: string) => {
      const cleanId = identifier.trim();
      if (!cleanId || !password.trim()) {
        return { ok: false, error: "Zəhmət olmasa bütün xanaları doldurun." };
      }

      const found = accounts.find(
        (acc) =>
          acc.email.toLowerCase() === cleanId.toLowerCase() ||
          acc.username.toLowerCase() === cleanId.toLowerCase()
      );

      if (found) {
        if (found.password !== password) {
          return { ok: false, error: "Şifrə yanlışdır. Yenidən cəhd edin." };
        }
        setUser((prev) => ({
          ...prev,
          isLoggedIn: true,
          username: found.username,
          email: found.email,
        }));
        return { ok: true };
      }

      // Allow instant login for demo convenience if account doesn't exist yet
      const derivedName = cleanId.includes("@") ? cleanId.split("@")[0] : cleanId;
      const derivedEmail = cleanId.includes("@") ? cleanId : `${cleanId}@gameru.az`;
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
        return { ok: false, error: "İstifadəçi adı ən azı 3 simvol olmalıdır." };
      }
      if (!cleanEmail.includes("@")) {
        return { ok: false, error: "Düzgün e-poçt ünvanı daxil edin." };
      }
      if (password.length < 4) {
        return { ok: false, error: "Şifrə ən azı 4 simvol olmalıdır." };
      }

      const exists = accounts.some(
        (acc) =>
          acc.email.toLowerCase() === cleanEmail.toLowerCase() ||
          acc.username.toLowerCase() === cleanUser.toLowerCase()
      );
      if (exists) {
        return {
          ok: false,
          error: "Bu istifadəçi adı və ya e-poçt artıq qeydiyyatdan keçib.",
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
        totalWon: 0,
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
    (wonAmount: number, gameTitle?: string, gameSlug?: string) => {
      setUser((prev) => ({
        ...prev,
        totalSpins: prev.totalSpins + 1,
        totalWon: Number((prev.totalWon + wonAmount).toFixed(2)),
      }));

      if (wonAmount > 0 && gameTitle && gameSlug) {
        const playerWinner: TopWinner = {
          id: `you-${Date.now()}`,
          nickname: user.isLoggedIn ? user.username : "Sən (Qonaq)",
          gameTitle,
          gameSlug,
          amount: Number(wonAmount.toFixed(2)),
          timeAgo: "indicə",
          avatarBg: "from-amber-400 via-yellow-300 to-sky-400",
          isUser: true,
        };
        setWinners((prev) => [playerWinner, ...prev.slice(0, 14)]);
      }
    },
    [user.isLoggedIn, user.username]
  );

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  return (
    <CasinoContext.Provider
      value={{
        balance,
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
