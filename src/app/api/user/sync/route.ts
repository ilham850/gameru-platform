import { NextResponse } from "next/server";
import {
  flushAdminStoreToCloud,
  hydrateAdminStoreFromCloud,
  upsertUser,
  writeAdminStore,
  type AdminCurrency,
  type AdminUserRecord,
  type StoredPromoFsState,
} from "@/lib/adminStore";
import {
  isPersistentCloudDbConfigured,
  loadPersistedUser,
  savePersistedUser,
  type PersistedUserAccount,
} from "@/lib/persistentDb";

const CURRENCY_RATES: Record<AdminCurrency, number> = {
  RUB: 1,
  USD: 1 / 90,
  AZN: 1.7 / 90,
};

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function buildAccountFromAdminUser(u: AdminUserRecord): PersistedUserAccount {
  const cur: AdminCurrency = u.currency || "RUB";
  const inferredRub =
    typeof u.balanceRub === "number" && Number.isFinite(u.balanceRub)
      ? u.balanceRub
      : typeof u.balances?.RUB === "number" && u.balances.RUB > 0
      ? u.balances.RUB
      : typeof u.balances?.[cur] === "number" && u.balances[cur] > 0
      ? round2(u.balances[cur] / (CURRENCY_RATES[cur] || 1))
      : 0;

  return {
    id: u.id,
    username: u.username,
    email: u.email,
    telegramId: u.telegramId,
    currency: cur,
    depositCurrency: u.depositCurrency || cur,
    balanceRub: Math.max(0, round2(inferredRub)),
    points: Math.max(0, Number(u.points) || 0),
    wheelLastSpinTs: Number(u.wheelLastSpinTs) || 0,
    confirmedDepositsCount: Math.max(0, Number(u.confirmedDepositsCount) || 0),
    wagerState: u.wagerState ?? {
      depositTotal: 0,
      requiredTurnover: 0,
      wageredAmount: 0,
      currency: cur,
    },
    userBonuses: Array.isArray(u.userBonuses) ? u.userBonuses : [],
    promoFs: u.promoFs ?? null,
    updatedAt: Number(u.updatedAt) || Date.now(),
  };
}

function isEmptyDefaultState(acc: Partial<PersistedUserAccount>): boolean {
  return (
    (Number(acc.balanceRub) || 0) === 0 &&
    (Number(acc.points) || 0) === 0 &&
    (Number(acc.wheelLastSpinTs) || 0) === 0 &&
    (Number(acc.confirmedDepositsCount) || 0) === 0 &&
    (!Array.isArray(acc.userBonuses) || acc.userBonuses.length === 0) &&
    !acc.promoFs
  );
}

function hasMeaningfulState(acc: PersistedUserAccount | null): boolean {
  if (!acc) return false;
  return !isEmptyDefaultState(acc);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = (searchParams.get("userId") ?? "").trim();
    const username = (searchParams.get("username") ?? "Гость").trim();
    const email = (searchParams.get("email") ?? "").trim();

    // 1. Load authoritative account from persistent cloud DB (survives Vercel deploys)
    const cloudAccount = await loadPersistedUser({ userId, username, email });

    // 2. Also hydrate admin store from Supabase for pending Telegram admin commands
    const store = await hydrateAdminStoreFromCloud();
    const effectiveId = cloudAccount?.id || userId;
    const adminUser = store.users.find(
      (u) =>
        (effectiveId && u.id.toLowerCase() === effectiveId.toLowerCase()) ||
        (email && email.includes("@") && u.email.toLowerCase() === email.toLowerCase()) ||
        (username !== "Гость" && u.username.toLowerCase() === username.toLowerCase())
    );

    const account: PersistedUserAccount | null =
      cloudAccount ?? (adminUser ? buildAccountFromAdminUser(adminUser) : null);

    if (!adminUser && !account) {
      return NextResponse.json({
        ok: true,
        isBlocked: false,
        account: null,
        promoFs: null,
        adjustments: [],
        pointAdjustments: [],
        notices: [],
        txStatusUpdates: [],
      });
    }

    const lookupId = adminUser?.id || account?.id || userId;
    const pendingAdjustments = store.adjustments.filter(
      (a) => a.userId === lookupId && !a.consumed
    );
    const pendingPointAdjustments = store.pointAdjustments.filter(
      (p) => p.userId === lookupId && !p.consumed
    );
    const pendingNotices = store.notices.filter(
      (n) => n.userId === lookupId && !n.consumed
    );
    const pendingTxUpdates = store.txStatusUpdates.filter(
      (u) => u.userId === lookupId && !u.consumed
    );

    if (
      pendingAdjustments.length > 0 ||
      pendingPointAdjustments.length > 0 ||
      pendingNotices.length > 0 ||
      pendingTxUpdates.length > 0
    ) {
      for (const a of pendingAdjustments) a.consumed = true;
      for (const p of pendingPointAdjustments) p.consumed = true;
      for (const n of pendingNotices) n.consumed = true;
      for (const u of pendingTxUpdates) u.consumed = true;
      writeAdminStore(store);
      await flushAdminStoreToCloud(false);
    }

    return NextResponse.json({
      ok: true,
      userId: lookupId,
      isBlocked: adminUser?.isBlocked ?? false,
      blockReason: adminUser?.blockReason ?? null,
      account,
      promoFs: account?.promoFs ?? adminUser?.promoFs ?? null,
      adjustments: pendingAdjustments,
      pointAdjustments: pendingPointAdjustments,
      notices: pendingNotices,
      txStatusUpdates: pendingTxUpdates,
      cloudDbActive: isPersistentCloudDbConfigured(),
    });
  } catch {
    return NextResponse.json({
      ok: false,
      isBlocked: false,
      account: null,
      promoFs: null,
      adjustments: [],
      pointAdjustments: [],
      notices: [],
      txStatusUpdates: [],
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userId?: string;
      username?: string;
      email?: string;
      currency?: AdminCurrency;
      depositCurrency?: AdminCurrency;
      balanceRub?: number;
      balanceDeltaRub?: number;
      lastServerUpdatedAt?: number;
      points?: number;
      wheelLastSpinTs?: number;
      confirmedDepositsCount?: number;
      wagerState?: PersistedUserAccount["wagerState"];
      userBonuses?: PersistedUserAccount["userBonuses"];
      promoFs?: StoredPromoFsState | null;
      force?: boolean;
    };

    const userId = (body.userId ?? "").trim();
    const username = (body.username ?? "Гость").trim();
    const email = (body.email ?? "").trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: "Missing userId" }, { status: 400 });
    }

    // Check existing persisted record first (DB is the single source of truth)
    const existingCloud = await loadPersistedUser({ userId, username, email });

    const store = await hydrateAdminStoreFromCloud();
    const { user } = upsertUser(store, {
      userId: existingCloud?.id || userId,
      username,
      email,
      currency: body.currency,
    });

    const existingAdmin = buildAccountFromAdminUser(user);
    const baseline = existingCloud ?? existingAdmin;
    const hasConfirmedDbRecord =
      existingCloud !== null ||
      (existingAdmin.balanceRub > 0 || existingAdmin.confirmedDepositsCount > 0);

    const hasAtomicDelta =
      typeof body.balanceDeltaRub === "number" &&
      Number.isFinite(body.balanceDeltaRub) &&
      body.balanceDeltaRub !== 0;

    // Guard against NaN / non-finite baseline
    const safeBaselineRub =
      typeof baseline.balanceRub === "number" &&
      Number.isFinite(baseline.balanceRub) &&
      baseline.balanceRub >= 0
        ? round2(baseline.balanceRub)
        : 0;

    // Protect DB from stale full-snapshot overwrites by another idle device
    if (
      !hasAtomicDelta &&
      typeof body.lastServerUpdatedAt === "number" &&
      body.lastServerUpdatedAt > 0 &&
      baseline.updatedAt > body.lastServerUpdatedAt
    ) {
      return NextResponse.json({
        ok: true,
        staleRejected: true,
        account: baseline,
        promoFs: baseline.promoFs,
      });
    }

    // Server-side bet <= current_balance security check (only when we have a confirmed DB balance)
    if (hasAtomicDelta && body.balanceDeltaRub! < 0 && hasConfirmedDbRecord) {
      const projected = round2(safeBaselineRub + body.balanceDeltaRub!);
      if (!Number.isFinite(projected) || projected < -0.05) {
        console.warn("[GAMERU][SYNC] Rejected bet exceeding DB balance:", {
          userId: baseline.id,
          safeBaselineRub,
          deltaRub: body.balanceDeltaRub,
          projected,
        });
        return NextResponse.json({
          ok: false,
          insufficientFunds: true,
          confirmedZeroBalance: safeBaselineRub === 0,
          error: "Недостаточно средств на балансе",
          account: { ...baseline, balanceRub: safeBaselineRub },
          promoFs: baseline.promoFs,
        });
      }
    }

    const incomingCurrency: AdminCurrency =
      body.currency === "RUB" || body.currency === "USD" || body.currency === "AZN"
        ? body.currency
        : baseline.currency;

    const incomingDepositCurrency: AdminCurrency =
      body.depositCurrency === "RUB" ||
      body.depositCurrency === "USD" ||
      body.depositCurrency === "AZN"
        ? body.depositCurrency
        : baseline.depositCurrency;

    // SINGLE SOURCE OF TRUTH: Frontend can NEVER overwrite balance directly!
    // Only atomic balanceDeltaRub (bets, wins, bonuses) modifies safeBaselineRub.
    // Never allow NaN / null / undefined / negative values to zero out a real balance.
    let nextBalanceRub = safeBaselineRub;
    if (hasAtomicDelta) {
      const computed = round2(safeBaselineRub + body.balanceDeltaRub!);
      if (Number.isFinite(computed) && computed >= -0.05) {
        nextBalanceRub = Math.max(0, computed);
      } else {
        console.error("[GAMERU][SYNC] Blocked invalid computed balanceRub:", {
          userId: baseline.id,
          safeBaselineRub,
          deltaRub: body.balanceDeltaRub,
          computed,
        });
        nextBalanceRub = safeBaselineRub;
      }
      console.info("[GAMERU][SYNC] Atomic balance update:", {
        userId: baseline.id,
        prevBalanceRub: safeBaselineRub,
        deltaRub: body.balanceDeltaRub,
        nextBalanceRub,
      });
    }

    const candidate: PersistedUserAccount = {
      id: existingCloud?.id || user.id || userId,
      username: username || baseline.username,
      email: email || baseline.email,
      telegramId: baseline.telegramId,
      currency: incomingCurrency,
      depositCurrency: incomingDepositCurrency,
      balanceRub: nextBalanceRub,
      points:
        typeof body.points === "number" && Number.isFinite(body.points)
          ? Math.max(0, Math.floor(body.points))
          : baseline.points,
      // Wheel cooldown timestamp is monotonic: never roll back a newer spin timestamp
      wheelLastSpinTs: Math.max(
        baseline.wheelLastSpinTs || 0,
        typeof body.wheelLastSpinTs === "number" && Number.isFinite(body.wheelLastSpinTs)
          ? body.wheelLastSpinTs
          : 0
      ),
      confirmedDepositsCount:
        typeof body.confirmedDepositsCount === "number" &&
        Number.isFinite(body.confirmedDepositsCount)
          ? Math.max(baseline.confirmedDepositsCount, Math.floor(body.confirmedDepositsCount))
          : baseline.confirmedDepositsCount,
      wagerState: body.wagerState ?? baseline.wagerState,
      userBonuses: Array.isArray(body.userBonuses)
        ? body.userBonuses
        : baseline.userBonuses,
      promoFs:
        body.promoFs !== undefined
          ? body.promoFs
            ? { ...body.promoFs, updatedAt: new Date().toISOString() }
            : null
          : baseline.promoFs,
      updatedAt: Math.max(Date.now(), (baseline.updatedAt || 0) + 1),
    };

    // Guard: reject accidental zero-state overwrite unless explicitly forced by real user action
    if (!body.force && hasMeaningfulState(baseline) && isEmptyDefaultState(candidate)) {
      return NextResponse.json({
        ok: true,
        preserved: true,
        account: baseline,
        promoFs: baseline.promoFs,
      });
    }

    // Persist into adminStore
    user.id = candidate.id;
    user.currency = candidate.currency;
    user.depositCurrency = candidate.depositCurrency;
    user.balanceRub = candidate.balanceRub;
    user.balances = {
      RUB: candidate.balanceRub,
      USD: round2(candidate.balanceRub * CURRENCY_RATES.USD),
      AZN: round2(candidate.balanceRub * CURRENCY_RATES.AZN),
    };
    user.points = candidate.points;
    user.wheelLastSpinTs = candidate.wheelLastSpinTs;
    user.confirmedDepositsCount = candidate.confirmedDepositsCount;
    user.wagerState = candidate.wagerState;
    user.userBonuses = candidate.userBonuses;
    user.promoFs = candidate.promoFs;
    user.updatedAt = candidate.updatedAt;
    writeAdminStore(store);
    await flushAdminStoreToCloud(false);

    // Persist into permanent Cloud DB (Supabase / Redis)
    const cloudSaved = await savePersistedUser(candidate);

    return NextResponse.json({
      ok: true,
      cloudSaved,
      account: candidate,
      promoFs: candidate.promoFs,
    });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
