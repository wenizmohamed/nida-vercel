import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";
import { publishOrderEvent } from "@/lib/realtime";
import { sendApnsLiveActivityPush } from "@/lib/apns";
import { sendWebPushNotification } from "@/lib/webpush";

const statusSchema = z.object({
  status: z.enum(["received", "preparing", "ready", "picked_up", "cancelled"]).optional(),
  reRing: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status payload" }, { status: 400 });
  }

  const store = getStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Strict multi-tenant isolation
  if (session.role !== "super_admin" && order.tenantId !== session.tenantId) {
    return NextResponse.json({ error: "Forbidden: cross-tenant order access blocked" }, { status: 403 });
  }

  const nowIso = new Date().toISOString();
  const nextStatus = parsed.data.status || order.status;
  order.status = nextStatus;
  order.updatedAt = nowIso;

  if (nextStatus === "ready" || parsed.data.reRing) {
    order.ringCount += 1;
    order.lastRingAt = nowIso;
    if (!order.readyAt) order.readyAt = nowIso;
  }
  if (nextStatus === "picked_up") {
    order.pickedUpAt = nowIso;
  }

  const tenant = store.tenants.find((t) => t.id === order.tenantId);
  const restaurantNameAr = tenant?.nameAr || "BALDOUR";

  // 1) Broadcast instant SSE update to Customer Pager + Counter Display
  publishOrderEvent({
    type: parsed.data.reRing
      ? "order.ring"
      : nextStatus === "picked_up"
      ? "order.picked_up"
      : "order.updated",
    tenantId: order.tenantId,
    branchId: order.branchId,
    orderId: order.id,
    order,
    timestamp: nowIso,
  });

  // 2) Dispatch Apple APNs Live Activity & Android Web Push to all subscribed devices
  const regs = store.pushRegistrations.filter((r) => r.orderId === order.id);
  const pushSummary: Array<Record<string, unknown>> = [];

  for (const reg of regs) {
    if (reg.platform === "ios_live_activity" && reg.apnsActivityToken) {
      const res = await sendApnsLiveActivityPush({
        activityPushToken: reg.apnsActivityToken,
        orderNumber: order.orderNumber,
        restaurantNameAr,
        status: order.status,
        ringCount: order.ringCount,
        isReRing: parsed.data.reRing,
      });
      pushSummary.push({ platform: "ios_live_activity", ...res });
    } else if (
      reg.platform === "web_push" &&
      reg.webPushEndpoint &&
      reg.webPushP256dh &&
      reg.webPushAuth
    ) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const res = await sendWebPushNotification({
        endpoint: reg.webPushEndpoint,
        p256dh: reg.webPushP256dh,
        auth: reg.webPushAuth,
        orderNumber: order.orderNumber,
        restaurantNameAr,
        status: order.status,
        url: `${appUrl}/o/${order.qrToken}`,
      });
      pushSummary.push({ platform: "web_push", ...res });
    }
  }

  // Always include a live-ready APNs payload preview in audit telemetry for ready/re-ring verification
  if (pushSummary.length === 0 && (nextStatus === "ready" || parsed.data.reRing)) {
    const preview = await sendApnsLiveActivityPush({
      activityPushToken: "preview_no_device_bound",
      orderNumber: order.orderNumber,
      restaurantNameAr,
      status: order.status,
      ringCount: order.ringCount,
      isReRing: parsed.data.reRing,
    });
    pushSummary.push({ platform: "ios_live_activity_template", mode: preview.mode, topic: preview.topic, event: preview.event });
  }

  appendAudit({
    tenantId: order.tenantId,
    actorUserId: session.userId,
    action: parsed.data.reRing ? "order.rering" : `order.status.${nextStatus}`,
    resourceType: "order",
    resourceId: order.id,
    metadata: { orderNumber: order.orderNumber, ringCount: order.ringCount, pushDispatches: pushSummary.length },
  });

  return NextResponse.json({ ok: true, order, pushSummary });
}
