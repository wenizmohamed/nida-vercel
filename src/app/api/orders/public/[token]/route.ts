import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, verifyOrderQrToken } from "@/lib/security";
import { getStore } from "@/lib/store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`public_order:${ip}`, 180, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { token } = await context.params;
  const verified = verifyOrderQrToken(token);
  if (!verified.valid) {
    return NextResponse.json(
      { error: "رمز التتبع غير صالح أو منتهي الصلاحية", reason: verified.reason },
      { status: 401 }
    );
  }

  const store = getStore();
  const order = store.orders.find(
    (o) => o.id === verified.payload.oid && o.tenantId === verified.payload.tid
  );
  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  if (Date.now() > new Date(order.qrExpiresAt).getTime()) {
    return NextResponse.json({ error: "انتهت صلاحية جلسة هذا الطلب", reason: "expired" }, { status: 410 });
  }

  const tenant = store.tenants.find((t) => t.id === order.tenantId);
  const branch = store.branches.find((b) => b.id === order.branchId);
  const hasReview = store.reviews.some((r) => r.orderId === order.id);

  // Strictly scoped public payload: zero customer PII, zero other tenant data
  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      ringCount: order.ringCount,
      lastRingAt: order.lastRingAt || null,
      readyAt: order.readyAt || null,
      pickedUpAt: order.pickedUpAt || null,
      createdAt: order.createdAt,
      qrExpiresAt: order.qrExpiresAt,
      source: order.source,
      receiptUrl: order.receiptUrl || null,
    },
    restaurant: {
      nameAr: tenant?.nameAr || "BALDOUR",
      nameEn: tenant?.nameEn || "BALDOUR",
      logoUrl: tenant?.logoUrl || "",
      accentColor: tenant?.accentColor || "#0F766E",
      googleReviewUrl: tenant?.googleReviewUrl || "",
      chimePreset: tenant?.chimePreset || "warm_bell",
    },
    branch: {
      nameAr: branch?.nameAr || "",
      nameEn: branch?.nameEn || "",
      city: branch?.city || "",
    },
    hasReview,
    vapidPublicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "",
  });
}
