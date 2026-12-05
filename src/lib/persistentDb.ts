/**
 * Persistent Cloud Key-Value Database Adapter
 * Primary: Supabase REST API (table: gameru_kv)
 * Fallback: Vercel KV / Upstash Redis REST API
 *
 * Survives all Vercel serverless deployments, cold starts, and works 24/7 with Telegram Webhook.
 *
 * Required Supabase env vars on Vercel:
 * - SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)
 * - SUPABASE_SERVICE_ROLE_KEY (recommended for server routes; or SUPABASE_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY)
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

const SUPABASE_TABLE = "gameru_kv";

function getSupabaseConfig(): { url: string; key: string } | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ""), key };
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    ""
  ).trim();
  const token = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    ""
  ).trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export function getCloudDbProvider(): "supabase" | "redis" | "none" {
  if (getSupabaseConfig()) return "supabase";
  if (getRedisConfig()) return "redis";
  return "none";
}

export function isPersistentCloudDbConfigured(): boolean {
  return getCloudDbProvider() !== "none";
}

async function supabaseGet<T>(key: string): Promise<T | null> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const endpoint = `${cfg.url}/rest/v1/${SUPABASE_TABLE}?key=eq.${encodeURIComponent(
    key
  )}&select=value&limit=1`;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(endpoint, {
        method: "GET",
        headers: {
          apikey: cfg.key,
          Authorization: `Bearer ${cfg.key}`,
          Accept: "application/json",
        },
        cache: "no-store",
      });
      if (!res.ok) {
        if (attempt === 0) continue;
        console.error("[GAMERU][DB] supabaseGet failed:", res.status, key);
        return null;
      }
      const rows = (await res.json()) as Array<{ value?: T }>;
      if (!Array.isArray(rows) || rows.length === 0) return null;
      return rows[0]?.value ?? null;
    } catch (err) {
      if (attempt === 0) continue;
      console.error("[GAMERU][DB] supabaseGet error:", key, err);
      return null;
    }
  }
  return null;
}

async function supabaseSet(key: string, value: unknown): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return null as unknown as boolean;
  try {
    const endpoint = `${cfg.url}/rest/v1/${SUPABASE_TABLE}?on_conflict=key`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: cfg.key,
        Authorization: `Bearer ${cfg.key}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({
        key,
        value,
        updated_at: new Date().toISOString(),
      }),
      cache: "no-store",
    });
    return res.ok;
  } catch {
    return false;
  }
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
  if (getSupabaseConfig()) {
    return supabaseGet<T>(key);
  }
  const raw = await redisCommand<string | null>(["GET", key]);
  if (!raw || typeof raw !== "string") return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function dbSetJson(key: string, value: unknown): Promise<boolean> {
  if (getSupabaseConfig()) {
    return supabaseSet(key, value);
  }
  const res = await redisCommand<string>(["SET", key, JSON.stringify(value)]);
  return res === "OK";
}

async function dbGetString(key: string): Promise<string | null> {
  if (getSupabaseConfig()) {
    const val = await supabaseGet<string | { id?: string }>(key);
    if (typeof val === "string") return val;
    if (val && typeof val === "object" && typeof val.id === "string") return val.id;
    return null;
  }
  const raw = await redisCommand<string | null>(["GET", key]);
  return typeof raw === "string" ? raw : null;
}

async function dbSetString(key: string, value: string): Promise<boolean> {
  if (getSupabaseConfig()) {
    return supabaseSet(key, value);
  }
  const res = await redisCommand<string>(["SET", key, value]);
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

export const ADMIN_STORE_CLOUD_KEY = "gameru:v1:admin_store";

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
    const mappedId = await dbGetString(emailIndexKey(cleanEmail));
    if (mappedId) {
      const byEmail = await dbGetJson<PersistedUserAccount>(userKey(mappedId));
      if (byEmail) return byEmail;
    }
  }

  // 3. Lookup by username index -> immutable user_id
  if (cleanUser && cleanUser !== "Гость") {
    const mappedId = await dbGetString(usernameIndexKey(cleanUser));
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
    await dbSetString(usernameIndexKey(account.username), cleanId);
  }
  if (account.email && account.email.trim().includes("@")) {
    await dbSetString(emailIndexKey(account.email), cleanId);
  }
  return true;
}
