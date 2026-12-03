/**
 * Persistent Cloud Key-Value Database Adapter (Vercel KV / Upstash Redis REST)
 * Survives all Vercel serverless deployments and cold starts.
 *
 * Supported env vars (configured automatically when connecting Vercel KV / Upstash Redis in Vercel Storage):
 * - KV_REST_API_URL + KV_REST_API_TOKEN
 * - UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN
 */

export interface PersistedUserAccount {
  id: string;
  username: string;
  email: string;
  telegramId?: string;
  currency: "RUB" | "USD" | "AZN";
  depositCurrency: "RUB" | "USD" | "AZN";
  balanceRub: number;
  points: number;
  wheelLastSpinTs: number;
  confirmedDepositsCount: number;
  wagerState: {
    depositTotal: number;
    requiredTurnover: number;
    wageredAmount: number;
    currency: "RUB" | "USD" | "AZN";
  };
  userBonuses: Array<{
    id: string;
    title: string;
    description: string;
    badge: string;
    freeSpins?: number;
    bonusAmount?: number;
    currency?: "RUB" | "USD" | "AZN";
    source: "admin" | "deposit_stage" | "wheel";
    createdAt: string;
  }>;
  promoFs: {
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
  } | null;
  updatedAt: number;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    "";
  const token =
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    "";
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isPersistentCloudDbConfigured(): boolean {
  return getRedisConfig() !== null;
}

async function redisCommand<T = unknown>(
  args: (string | number)[]
): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: T };
    return json.result ?? null;
  } catch {
    return null;
  }
}

export async function dbGetJson<T>(key: string): Promise<T | null> {
  const raw = await redisCommand<string | null>(["GET", key]);
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function dbSetJson(key: string, value: unknown): Promise<boolean> {
  const res = await redisCommand<string>(["SET", key, JSON.stringify(value)]);
  return res === "OK";
}

function userKey(userId: string) {
  return `gameru:v1:user:${userId.trim().toLowerCase()}`;
}

function usernameIndexKey(username: string) {
  return `gameru:v1:idx:username:${username.trim().toLowerCase()}`;
}

function emailIndexKey(email: string) {
  return `gameru:v1:idx:email:${email.trim().toLowerCase()}`;
}

export async function loadPersistedUser(query: {
  userId?: string;
  username?: string;
  email?: string;
}): Promise<PersistedUserAccount | null> {
  if (!isPersistentCloudDbConfigured()) return null;

  const cleanId = query.userId?.trim();
  const cleanUser = query.username?.trim();
  const cleanEmail = query.email?.trim();

  // 1. Direct lookup by immutable user_id
  if (cleanId) {
    const byId = await dbGetJson<PersistedUserAccount>(userKey(cleanId));
    if (byId) return byId;
  }

  // 2. Lookup by email index -> immutable user_id
  if (cleanEmail && cleanEmail.includes("@")) {
    const mappedId = await redisCommand<string | null>([
      "GET",
      emailIndexKey(cleanEmail),
    ]);
    if (mappedId) {
      const byEmail = await dbGetJson<PersistedUserAccount>(userKey(mappedId));
      if (byEmail) return byEmail;
    }
  }

  // 3. Lookup by username index -> immutable user_id
  if (cleanUser && cleanUser !== "Гость") {
    const mappedId = await redisCommand<string | null>([
      "GET",
      usernameIndexKey(cleanUser),
    ]);
    if (mappedId) {
      const byName = await dbGetJson<PersistedUserAccount>(userKey(mappedId));
      if (byName) return byName;
    }
  }

  return null;
}

export async function savePersistedUser(
  account: PersistedUserAccount
): Promise<boolean> {
  if (!isPersistentCloudDbConfigured()) return false;
  const cleanId = account.id.trim();
  if (!cleanId) return false;

  const ok = await dbSetJson(userKey(cleanId), account);
  if (!ok) return false;

  // Keep secondary lookup indexes pointing to the immutable user_id
  if (account.username && account.username.trim() && account.username !== "Гость") {
    await redisCommand(["SET", usernameIndexKey(account.username), cleanId]);
  }
  if (account.email && account.email.trim().includes("@")) {
    await redisCommand(["SET", emailIndexKey(account.email), cleanId]);
  }
  return true;
}
