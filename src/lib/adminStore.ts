import fs from "fs";
import path from "path";
import os from "os";

export type AdminCurrency = "RUB" | "AZN" | "USD";

export const ADMIN_CURRENCIES: AdminCurrency[] = ["RUB", "AZN", "USD"];

export interface AdminUserRecord {
  id: string;
  username: string;
  email: string;
  telegramId?: string;
  currency: AdminCurrency;
  balances: Record<AdminCurrency, number>;
  isBlocked: boolean;
  blockReason?: string;
  createdAt: string;
  lastActiveAt: string;
}

export interface AdminTransactionRecord {
  id: string;
  eventId: string;
  userId: string;
  username: string;
  type: "deposit" | "withdraw";
  amount: number;
  currency: AdminCurrency;
  methodLabel: string;
  destination?: string;
  status: "Зачислено" | "В обработке" | "Одобрено" | "Отклонено";
  createdAt: string;
  updatedAt?: string;
}

export interface PendingBalanceAdjustment {
  id: string;
  userId: string;
  username: string;
  delta: number;
  currency: AdminCurrency;
  reason: string;
  createdAt: string;
  consumed: boolean;
}

export interface PendingUserNotice {
  id: string;
  userId: string;
  username: string;
  title: string;
  message: string;
  status: "success" | "processing" | "info";
  badgeText: string;
  createdAt: string;
  consumed: boolean;
}

export interface AdminBotSession {
  step:
    | "idle"
    | "search_user"
    | "balance_amount"
    | "block_reason";
  targetUserId?: string;
  targetCurrency?: AdminCurrency;
  updatedAt: number;
}

export interface AdminStoreData {
  users: AdminUserRecord[];
  transactions: AdminTransactionRecord[];
  adjustments: PendingBalanceAdjustment[];
  notices: PendingUserNotice[];
  processedEventIds: string[];
  processedUpdateIds: number[];
  adminSessions: Record<string, AdminBotSession>;
}

const DEFAULT_STORE: AdminStoreData = {
  users: [
    {
      id: "USR-1001",
      username: "Гость",
      email: "guest@gameru.vip",
      currency: "RUB",
      balances: { RUB: 125000, AZN: 2337.5, USD: 1375 },
      isBlocked: false,
      createdAt: "02.12.2026, 12:00",
      lastActiveAt: "02.12.2026, 17:00",
    },
  ],
  transactions: [],
  adjustments: [],
  notices: [],
  processedEventIds: [],
  processedUpdateIds: [],
  adminSessions: {},
};

function resolveStorePath(): string {
  const localDir = path.join(process.cwd(), "data");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, "admin-store.json");
  } catch {
    return path.join(os.tmpdir(), "gameru-admin-store.json");
  }
}

export function readAdminStore(): AdminStoreData {
  const filePath = resolveStorePath();
  try {
    if (!fs.existsSync(filePath)) {
      const initial = structuredClone(DEFAULT_STORE);
      fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<AdminStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : structuredClone(DEFAULT_STORE.users),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      adjustments: Array.isArray(parsed.adjustments) ? parsed.adjustments : [],
      notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      processedEventIds: Array.isArray(parsed.processedEventIds) ? parsed.processedEventIds : [],
      processedUpdateIds: Array.isArray(parsed.processedUpdateIds) ? parsed.processedUpdateIds : [],
      adminSessions:
        parsed.adminSessions && typeof parsed.adminSessions === "object"
          ? parsed.adminSessions
          : {},
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

export function writeAdminStore(data: AdminStoreData): void {
  const filePath = resolveStorePath();
  // Keep idempotency arrays bounded
  if (data.processedEventIds.length > 1000) {
    data.processedEventIds = data.processedEventIds.slice(-1000);
  }
  if (data.processedUpdateIds.length > 1000) {
    data.processedUpdateIds = data.processedUpdateIds.slice(-1000);
  }
  if (data.transactions.length > 500) {
    data.transactions = data.transactions.slice(0, 500);
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

export function formatRuDateTime(date = new Date()): string {
  return date.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatCurrencyAmount(amount: number, currency: AdminCurrency): string {
  const formatted = amount.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${currency}`;
}

export function findUserByQuery(
  store: AdminStoreData,
  query: string
): AdminUserRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return store.users;
  return store.users.filter(
    (u) =>
      u.id.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.telegramId && u.telegramId.toLowerCase().includes(q))
  );
}

export function upsertUser(
  store: AdminStoreData,
  input: {
    username: string;
    email?: string;
    currency?: AdminCurrency;
    telegramId?: string;
    balanceInCurrency?: number;
  }
): { user: AdminUserRecord; isNew: boolean } {
  const cleanUsername = input.username.trim() || "Гость";
  const now = formatRuDateTime();
  const existing = store.users.find(
    (u) =>
      u.username.toLowerCase() === cleanUsername.toLowerCase() ||
      (input.email && u.email.toLowerCase() === input.email.trim().toLowerCase())
  );

  if (existing) {
    existing.lastActiveAt = now;
    if (input.currency) existing.currency = input.currency;
    if (input.email && !existing.email) existing.email = input.email.trim();
    if (input.telegramId) existing.telegramId = input.telegramId;
    if (
      typeof input.balanceInCurrency === "number" &&
      !Number.isNaN(input.balanceInCurrency) &&
      input.currency
    ) {
      existing.balances[input.currency] = Number(input.balanceInCurrency.toFixed(2));
    }
    return { user: existing, isNew: false };
  }

  const nextNum = 1001 + store.users.length;
  const currency: AdminCurrency = input.currency ?? "RUB";
  const newUser: AdminUserRecord = {
    id: `USR-${nextNum}`,
    username: cleanUsername,
    email: input.email?.trim() || `${cleanUsername.toLowerCase()}@gameru.vip`,
    telegramId: input.telegramId,
    currency,
    balances: {
      RUB: currency === "RUB" && typeof input.balanceInCurrency === "number" ? input.balanceInCurrency : 125000,
      AZN: currency === "AZN" && typeof input.balanceInCurrency === "number" ? input.balanceInCurrency : 0,
      USD: currency === "USD" && typeof input.balanceInCurrency === "number" ? input.balanceInCurrency : 0,
    },
    isBlocked: false,
    createdAt: now,
    lastActiveAt: now,
  };
  store.users.unshift(newUser);
  return { user: newUser, isNew: true };
}

export function computePlatformStats(store: AdminStoreData) {
  const totalUsers = store.users.length;
  const blockedUsers = store.users.filter((u) => u.isBlocked).length;
  const todayPrefix = formatRuDateTime().slice(0, 10);
  const newToday = store.users.filter((u) => u.createdAt.startsWith(todayPrefix)).length;

  const depositsByCurrency: Record<AdminCurrency, { count: number; total: number }> = {
    RUB: { count: 0, total: 0 },
    AZN: { count: 0, total: 0 },
    USD: { count: 0, total: 0 },
  };
  const withdrawsByCurrency: Record<AdminCurrency, { count: number; total: number }> = {
    RUB: { count: 0, total: 0 },
    AZN: { count: 0, total: 0 },
    USD: { count: 0, total: 0 },
  };

  let pendingWithdraws = 0;

  for (const tx of store.transactions) {
    if (tx.type === "deposit") {
      depositsByCurrency[tx.currency].count += 1;
      depositsByCurrency[tx.currency].total = Number(
        (depositsByCurrency[tx.currency].total + tx.amount).toFixed(2)
      );
    } else {
      if (tx.status === "В обработке") pendingWithdraws += 1;
      if (tx.status !== "Отклонено") {
        withdrawsByCurrency[tx.currency].count += 1;
        withdrawsByCurrency[tx.currency].total = Number(
          (withdrawsByCurrency[tx.currency].total + tx.amount).toFixed(2)
        );
      }
    }
  }

  return {
    totalUsers,
    newToday,
    blockedUsers,
    pendingWithdraws,
    depositsByCurrency,
    withdrawsByCurrency,
  };
}
