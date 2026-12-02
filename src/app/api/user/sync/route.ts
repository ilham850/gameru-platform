import { NextResponse } from "next/server";
import {
  readAdminStore,
  upsertUser,
  writeAdminStore,
  type StoredPromoFsState,
} from "@/lib/adminStore";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = (searchParams.get("userId") ?? "").trim();
    const username = (searchParams.get("username") ?? "Гость").trim();

    const store = readAdminStore();
    const user = store.users.find(
      (u) =>
        (userId && u.id.toLowerCase() === userId.toLowerCase()) ||
        u.username.toLowerCase() === username.toLowerCase()
    );

    if (!user) {
      return NextResponse.json({
        ok: true,
        isBlocked: false,
        adjustments: [],
        notices: [],
      });
    }

    const pendingAdjustments = store.adjustments.filter(
      (a) => a.userId === user.id && !a.consumed
    );
    const pendingPointAdjustments = store.pointAdjustments.filter(
      (p) => p.userId === user.id && !p.consumed
    );
    const pendingNotices = store.notices.filter(
      (n) => n.userId === user.id && !n.consumed
    );
    const pendingTxUpdates = store.txStatusUpdates.filter(
      (u) => u.userId === user.id && !u.consumed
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
    }

    return NextResponse.json({
      ok: true,
      userId: user.id,
      isBlocked: user.isBlocked,
      blockReason: user.blockReason ?? null,
      promoFs: user.promoFs ?? null,
      adjustments: pendingAdjustments,
      pointAdjustments: pendingPointAdjustments,
      notices: pendingNotices,
      txStatusUpdates: pendingTxUpdates,
    });
  } catch {
    return NextResponse.json({
      ok: false,
      isBlocked: false,
      promoFs: null,
      adjustments: [],
      notices: [],
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      userId?: string;
      username?: string;
      email?: string;
      promoFs?: StoredPromoFsState | null;
    };
    const userId = (body.userId ?? "").trim();
    const username = (body.username ?? "Гость").trim();
    const email = (body.email ?? "").trim();

    if (!userId) {
      return NextResponse.json({ ok: false, error: "Missing userId" }, { status: 400 });
    }

    const store = readAdminStore();
    const { user } = upsertUser(store, {
      userId,
      username,
      email,
    });
    user.promoFs = body.promoFs
      ? { ...body.promoFs, updatedAt: new Date().toISOString() }
      : null;
    writeAdminStore(store);

    return NextResponse.json({ ok: true, promoFs: user.promoFs });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
