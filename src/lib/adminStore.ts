import fs from "fs";
import path from "path";
import os from "os";
import {
  ADMIN_STORE_CLOUD_KEY,
  dbGetJson,
  dbSetJson,
  isPersistentCloudDbConfigured,
  loadPersistedUser,
  savePersistedUser,
  type PersistedUserAccount,
} from "@/lib/persistentDb";

export type AdminCurrency = "RUB" | "AZN" | "USD";

export const ADMIN_CURRENCIES: AdminCurrency[] = ["RUB", "AZN", "USD"];

export interface StoredPromoFsState {
  id: string;
  packageSpins: number;
  remainingSpins: number;
  status: "spinning" | "wagering" | "completed";
  wagerMultiplier: number;
  maxPostWagerUsd: number;
  maxTotalWinUsd: number;
  fsRawWinUsd: number;
  wagerRequiredUsd: number;
  wagerCompletedUsd: number;
  fsFundsLockedUsd: number;
  sourceLabel: string;
  updatedAt?: string;
}

export interface AdminUserRecord {
  id: string;
  username: string;
  email: string;
  telegramId?: string;
  currency: AdminCurrency;
  depositCurrency?: AdminCurrency;
  balanceRub?: number;
  balances: Record<AdminCurrency, number>;
  points: number;
  wheelLastSpinTs?: number;
  confirmedDepositsCount?: number;
  wagerState?: {
    depositTotal: number;
    requiredTurnover: number;
    wageredAmount: number;
    currency: AdminCurrency;
  };
  userBonuses?: Array<{
    id: string;
    title: string;
    description: string;
    badge: string;
    freeSpins?: number;
    bonusAmount?: number;
    currency?: AdminCurrency;
    source: "admin" | "deposit_stage" | "wheel";
    createdAt: string;
  }>;
  promoFs?: StoredPromoFsState | null;
  isBlocked: boolean;
  blockReason?: string;
  createdAt: string;
  lastActiveAt: string;
  updatedAt?: number;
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
  resetToZero?: boolean;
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

export interface PendingTxStatusUpdate {
  id: string;
  txId: string;
  userId: string;
  status: string;
  amount?: number;
  currency?: AdminCurrency;
  type?: "deposit" | "withdraw";
  consumed: boolean;
}

export interface PendingPointAdjustment {
  id: string;
  userId: string;
  delta: number;
  consumed: boolean;
}

export interface AdminBotSession {
  step:
    | "idle"
    | "search_user"
    | "balance_amount"
    | "points_amount"
    | "block_reason"
    | "artir_input"
    | "cixart_input";
  targetUserId?: string;
  targetCurrency?: AdminCurrency;
  updatedAt: number;
}

export interface AdminStoreData {
  users: AdminUserRecord[];
  transactions: AdminTransactionRecord[];
  adjustments: PendingBalanceAdjustment[];
  pointAdjustments: PendingPointAdjustment[];
  notices: PendingUserNotice[];
  txStatusUpdates: PendingTxStatusUpdate[];
  processedEventIds: string[];
  processedUpdateIds: number[];
  adminSessions: Record<string, AdminBotSession>;
}

const DEFAULT_STORE: AdminStoreData = {
  users: [
    {
      id: "100482",
      username: "Гость",
      email: "guest@gameru.vip",
      currency: "RUB",
      balances: { RUB: 0, AZN: 0, USD: 0 },
      points: 0,
      isBlocked: false,
      createdAt: "02.12.2026, 12:00",
      lastActiveAt: "02.12.2026, 17:00",
    },
  ],
  transactions: [],
  adjustments: [],
  pointAdjustments: [],
  notices: [],
  txStatusUpdates: [],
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
      users: Array.isArray(parsed.users)
        ? parsed.users.map((u) => ({ ...u, points: Number(u.points) || 0 }))
        : structuredClone(DEFAULT_STORE.users),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      adjustments: Array.isArray(parsed.adjustments) ? parsed.adjustments : [],
      pointAdjustments: Array.isArray(parsed.pointAdjustments)
        ? parsed.pointAdjustments
        : [],
      notices: Array.isArray(parsed.notices) ? parsed.notices : [],
      txStatusUpdates: Array.isArray(parsed.txStatusUpdates)
        ? parsed.txStatusUpdates
        : [],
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
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn("[GAMERU adminStore] writeAdminStore skipped:", err instanceof Error ? err.message : err);
  }
}

const ADMIN_RATES_FROM_RUB: Record<AdminCurrency, number> = {
  RUB: 1,
  USD: 1 / 90,
  AZN: 1.7 / 90,
};

function round2Admin(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Hydrate local/tmp admin store from Supabase/Cloud DB before handling a serverless request.
 */
export async function hydrateAdminStoreFromCloud(): Promise<AdminStoreData> {
  if (!isPersistentCloudDbConfigured()) {
    return readAdminStore();
  }
  const cloud = await dbGetJson<Partial<AdminStoreData>>(ADMIN_STORE_CLOUD_KEY);
  if (cloud && typeof cloud === "object") {
    const normalized: AdminStoreData = {
      users: Array.isArray(cloud.users)
        ? cloud.users.map((u) => ({ ...u, points: Number(u.points) || 0 }))
        : structuredClone(DEFAULT_STORE.users),
      transactions: Array.isArray(cloud.transactions) ? cloud.transactions : [],
      adjustments: Array.isArray(cloud.adjustments) ? cloud.adjustments : [],
      pointAdjustments: Array.isArray(cloud.pointAdjustments) ? cloud.pointAdjustments : [],
      notices: Array.isArray(cloud.notices) ? cloud.notices : [],
      txStatusUpdates: Array.isArray(cloud.txStatusUpdates) ? cloud.txStatusUpdates : [],
      processedEventIds: Array.isArray(cloud.processedEventIds) ? cloud.processedEventIds : [],
      processedUpdateIds: Array.isArray(cloud.processedUpdateIds) ? cloud.processedUpdateIds : [],
      adminSessions:
        cloud.adminSessions && typeof cloud.adminSessions === "object"
          ? cloud.adminSessions
          : {},
    };
    writeAdminStore(normalized);
    return normalized;
  }
  return readAdminStore();
}

/**
 * Persist admin store back to Supabase/Cloud DB.
 * When `applyAdminMutationsToUsers` is true (e.g. right after a Telegram Admin Bot action),
 * applies pending balance/point adjustments & FS grants directly to each user's Supabase record
 * so both PC and Mobile reflect the new balance immediately without double-crediting.
 */
export async function flushAdminStoreToCloud(
  applyAdminMutationsToUsers = false
): Promise<boolean> {
  const store = readAdminStore();
  if (!isPersistentCloudDbConfigured()) {
    return false;
  }

  if (applyAdminMutationsToUsers) {
    const touchedUserIds = new Set<string>();
    const unconsumedBal = store.adjustments.filter((a) => !a.consumed);
    const unconsumedPts = store.pointAdjustments.filter((p) => !p.consumed);

    for (const adj of unconsumedBal) touchedUserIds.add(adj.userId);
    for (const pt of unconsumedPts) touchedUserIds.add(pt.userId);

    for (const uid of touchedUserIds) {
      const adminUser = store.users.find((u) => u.id === uid);
      if (!adminUser) continue;

      const existing = await loadPersistedUser({
        userId: adminUser.id,
        username: adminUser.username,
        email: adminUser.email,
      });

      const cur: AdminCurrency = existing?.currency || adminUser.currency || "RUB";
      let nextBalanceRub =
        typeof existing?.balanceRub === "number"
          ? existing.balanceRub
          : typeof adminUser.balanceRub === "number"
          ? adminUser.balanceRub
          : adminUser.balances.RUB || 0;
      let nextPoints =
        typeof existing?.points === "number"
          ? existing.points
          : Number(adminUser.points) || 0;

      for (const adj of unconsumedBal) {
        if (adj.userId !== uid) continue;
        if (adj.resetToZero) {
          nextBalanceRub = 0;
        } else {
          const rate = ADMIN_RATES_FROM_RUB[adj.currency] || 1;
          nextBalanceRub = Math.max(0, round2Admin(nextBalanceRub + adj.delta / rate));
        }
        adj.consumed = true;
      }

      for (const pt of unconsumedPts) {
        if (pt.userId !== uid) continue;
        nextPoints = Math.max(0, nextPoints + (Number(pt.delta) || 0));
        pt.consumed = true;
      }

      adminUser.balanceRub = nextBalanceRub;
      adminUser.balances = {
        RUB: nextBalanceRub,
        USD: round2Admin(nextBalanceRub * ADMIN_RATES_FROM_RUB.USD),
        AZN: round2Admin(nextBalanceRub * ADMIN_RATES_FROM_RUB.AZN),
      };
      adminUser.points = nextPoints;
      adminUser.updatedAt = Math.max(Date.now(), (existing?.updatedAt || 0) + 1);

      const updatedAccount: PersistedUserAccount = {
        id: existing?.id || adminUser.id,
        username: existing?.username || adminUser.username,
        email: existing?.email || adminUser.email,
        telegramId: existing?.telegramId || adminUser.telegramId,
        currency: cur,
        depositCurrency: existing?.depositCurrency || adminUser.depositCurrency || cur,
        balanceRub: nextBalanceRub,
        points: nextPoints,
        wheelLastSpinTs: existing?.wheelLastSpinTs ?? adminUser.wheelLastSpinTs ?? 0,
        confirmedDepositsCount:
          existing?.confirmedDepositsCount ?? adminUser.confirmedDepositsCount ?? 0,
        wagerState: existing?.wagerState ?? adminUser.wagerState ?? {
          depositTotal: 0,
          requiredTurnover: 0,
          wageredAmount: 0,
          currency: cur,
        },
        userBonuses: existing?.userBonuses ?? adminUser.userBonuses ?? [],
        promoFs: adminUser.promoFs ?? existing?.promoFs ?? null,
        updatedAt: adminUser.updatedAt,
      };

      await savePersistedUser(updatedAccount);
    }

    writeAdminStore(store);
  }

  return dbSetJson(ADMIN_STORE_CLOUD_KEY, store);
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
    userId?: string;
    username: string;
    email?: string;
    currency?: AdminCurrency;
    telegramId?: string;
    balanceInCurrency?: number;
  }
): { user: AdminUserRecord; isNew: boolean } {
  const cleanUsername = input.username.trim() || "Гость";
  const cleanId = input.userId?.trim();
  const now = formatRuDateTime();
  const existing = store.users.find(
    (u) =>
      (cleanId && u.id.toLowerCase() === cleanId.toLowerCase()) ||
      u.username.toLowerCase() === cleanUsername.toLowerCase() ||
      (input.email && u.email.toLowerCase() === input.email.trim().toLowerCase())
  );

  if (existing) {
    existing.lastActiveAt = now;
    if (cleanId && existing.id !== cleanId) existing.id = cleanId;
    if (input.currency) existing.currency = input.currency;
    if (input.email && (!existing.email || existing.email.endsWith("@gameru.vip"))) {
      existing.email = input.email.trim();
    }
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

  const nextNum = String(100483 + store.users.length);
  const currency: AdminCurrency = input.currency ?? "RUB";
  const newUser: AdminUserRecord = {
    id: cleanId || nextNum,
    username: cleanUsername,
    email: input.email?.trim() || "",
    telegramId: input.telegramId,
    currency,
    balances: {
      RUB:
        currency === "RUB" && typeof input.balanceInCurrency === "number"
          ? Number(input.balanceInCurrency.toFixed(2))
          : 0,
      AZN:
        currency === "AZN" && typeof input.balanceInCurrency === "number"
          ? Number(input.balanceInCurrency.toFixed(2))
          : 0,
      USD:
        currency === "USD" && typeof input.balanceInCurrency === "number"
          ? Number(input.balanceInCurrency.toFixed(2))
          : 0,
    },
    points: 0,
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
