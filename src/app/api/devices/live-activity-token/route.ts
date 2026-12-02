import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyOrderQrToken } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";

const tokenSchema = z.object({
  qrToken: z.string().min(10),
  activityPushToken: z.string().min(16).max(512),
});

/**
 * Called by the native SwiftUI iOS App Clip (`BaldourAppClip`) immediately after
 * Activity<BaldourOrderAttributes>.request(...) emits a Live Activity push token.
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = tokenSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Live Activity registration payload" }, { status: 400 });
  }

  const verified = verifyOrderQrToken(parsed.data.qrToken);
  if (!verified.valid) {
    return NextResponse.json({ error: "Invalid or expired QR token", reason: verified.reason }, { status: 401 });
  }

  const store = getStore();
  const order = store.orders.find(
    (o) => o.id === verified.payload.oid && o.tenantId === verified.payload.tid
  );
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Upsert push token for this order
  const existing = store.pushRegistrations.find(
    (r) =>
      r.orderId === order.id &&
      r.platform === "ios_live_activity" &&
      r.apnsActivityToken === parsed.data.activityPushToken
  );

  if (!existing) {
    store.pushRegistrations.push({
      id: `push-${crypto.randomUUID().slice(0, 10)}`,
      orderId: order.id,
      tenantId: order.tenantId,
      platform: "ios_live_activity",
      apnsActivityToken: parsed.data.activityPushToken,
      createdAt: new Date().toISOString(),
    });
  }

  appendAudit({
    tenantId: order.tenantId,
    actorUserId: null,
    action: "apns.live_activity.registered",
    resourceType: "order",
    resourceId: order.id,
    metadata: { orderNumber: order.orderNumber, tokenPrefix: parsed.data.activityPushToken.slice(0, 12) },
  });

  return NextResponse.json({ ok: true, orderId: order.id, status: order.status });
}
