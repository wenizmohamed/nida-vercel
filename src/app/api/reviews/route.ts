import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyOrderQrToken } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";

const reviewSchema = z.object({
  qrToken: z.string().min(10),
  sentiment: z.enum(["positive", "negative"]),
  comment: z.string().max(600).default(""),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات التقييم غير صالحة" }, { status: 400 });
  }

  const verified = verifyOrderQrToken(parsed.data.qrToken);
  if (!verified.valid) {
    return NextResponse.json({ error: "جلسة الطلب منتهية أو غير صالحة" }, { status: 401 });
  }

  const store = getStore();
  const order = store.orders.find(
    (o) => o.id === verified.payload.oid && o.tenantId === verified.payload.tid
  );
  if (!order) {
    return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  }

  const tenant = store.tenants.find((t) => t.id === order.tenantId);
  const routedToGoogle = parsed.data.sentiment === "positive" && Boolean(tenant?.googleReviewUrl);

  const review = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    tenantId: order.tenantId,
    branchId: order.branchId,
    sentiment: parsed.data.sentiment,
    comment: parsed.data.comment.trim() || (parsed.data.sentiment === "positive" ? "تجربة ممتازة!" : "ملاحظة خاصة للإدارة"),
    routedToGoogle,
    createdAt: new Date().toISOString(),
  };

  store.reviews.unshift(review);
  appendAudit({
    tenantId: order.tenantId,
    actorUserId: null,
    action: `review.${parsed.data.sentiment}`,
    resourceType: "review",
    resourceId: review.id,
    metadata: { orderNumber: order.orderNumber, routedToGoogle },
  });

  return NextResponse.json({
    ok: true,
    review,
    googleReviewUrl: routedToGoogle ? tenant?.googleReviewUrl : null,
  });
}
