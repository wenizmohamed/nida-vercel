import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyOrderQrToken } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";

const webPushSchema = z.object({
  qrToken: z.string().min(10),
  subscription: z.object({
    endpoint: z.string().url(),
    keys: z.object({
      p256dh: z.string().min(8),
      auth: z.string().min(8),
    }),
  }),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = webPushSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Web Push subscription" }, { status: 400 });
  }

  const verified = verifyOrderQrToken(parsed.data.qrToken);
  if (!verified.valid) {
    return NextResponse.json({ error: "Invalid or expired QR token" }, { status: 401 });
  }

  const store = getStore();
  const order = store.orders.find(
    (o) => o.id === verified.payload.oid && o.tenantId === verified.payload.tid
  );
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const exists = store.pushRegistrations.find(
    (r) => r.orderId === order.id && r.webPushEndpoint === parsed.data.subscription.endpoint
  );

  if (!exists) {
    store.pushRegistrations.push({
      id: `push-${crypto.randomUUID().slice(0, 10)}`,
      orderId: order.id,
      tenantId: order.tenantId,
      platform: "web_push",
      webPushEndpoint: parsed.data.subscription.endpoint,
      webPushP256dh: parsed.data.subscription.keys.p256dh,
      webPushAuth: parsed.data.subscription.keys.auth,
      createdAt: new Date().toISOString(),
    });
  }

  appendAudit({
    tenantId: order.tenantId,
    actorUserId: null,
    action: "webpush.subscribed",
    resourceType: "order",
    resourceId: order.id,
    metadata: { orderNumber: order.orderNumber },
  });

  return NextResponse.json({ ok: true });
}
