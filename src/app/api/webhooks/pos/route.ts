import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyHmacWebhookSignature } from "@/lib/security";
import { optionalReceiptUrlSchema } from "@/lib/receipts";
import { appendAudit, createOrderRecord, getStore } from "@/lib/store";
import { publishOrderEvent } from "@/lib/realtime";
import { sendApnsLiveActivityPush } from "@/lib/apns";
import type { OrderStatus } from "@/lib/types";

const posPayloadSchema = z.object({
  event: z.enum(["order.created", "order.updated"]).default("order.created"),
  provider: z.string().min(2).max(50).default("generic-pos"),
  tenant_slug: z.string().min(1).max(80).optional(),
  branch_slug: z.string().min(1).max(100).optional(),
  order: z.object({
    id: z.string().min(1).max(140),
    reference: z.string().min(1).max(40),
    status: z.union([z.number(), z.string()]).optional(),
    receipt_url: optionalReceiptUrlSchema,
  }),
  simulate: z.boolean().optional(),
});

function mapPosStatus(raw: number | string | undefined): OrderStatus {
  const value = String(raw ?? "received").toLowerCase();
  if (["1", "pending", "received", "new"].includes(value)) return "received";
  if (["2", "3", "active", "preparing", "in_preparation"].includes(value)) return "preparing";
  if (["4", "ready", "done", "completed_preparation"].includes(value)) return "ready";
  if (["5", "closed", "picked_up", "delivered"].includes(value)) return "picked_up";
  if (["6", "void", "cancelled", "canceled"].includes(value)) return "cancelled";
  return "received";
}

/**
 * Generic POS adapter for systems other than Foodics.
 * Live requests require X-POS-Signature = sha256=<HMAC-SHA256 raw body>.
 * The POS may include its own HTTPS electronic receipt URL in order.receipt_url.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = posPayloadSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid POS webhook schema", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const demoMode = (process.env.NEXT_PUBLIC_DEMO_MODE || "true") === "true";
  const isSimulated = Boolean(parsed.data.simulate) && demoMode;
  const secret = process.env.POS_WEBHOOK_SECRET || "";
  if (!isSimulated) {
    if (!secret || secret.startsWith("replace-with-")) {
      return NextResponse.json({ error: "POS webhook secret is not configured" }, { status: 503 });
    }
    const signature = req.headers.get("x-pos-signature") || req.headers.get("x-signature");
    if (!verifyHmacWebhookSignature(rawBody, signature, secret)) {
      return NextResponse.json({ error: "Invalid POS HMAC signature" }, { status: 401 });
    }
  }

  const store = getStore();
  const tenant =
    store.tenants.find((item) => item.slug === parsed.data.tenant_slug) ||
    (isSimulated ? store.tenants[0] : undefined);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not matched for tenant_slug" }, { status: 404 });
  }

  const branch =
    store.branches.find(
      (item) => item.tenantId === tenant.id && item.slug === parsed.data.branch_slug
    ) || (isSimulated ? store.branches.find((item) => item.tenantId === tenant.id) : undefined);
  if (!branch) {
    return NextResponse.json({ error: "Branch not matched for branch_slug" }, { status: 404 });
  }

  const receiptUrl = parsed.data.order.receipt_url;
  const idempotencyKey =
    req.headers.get("idempotency-key") ||
    `${parsed.data.event}:${parsed.data.order.id}:${parsed.data.order.status ?? "init"}`;
  const dedupKey = `pos:${parsed.data.provider}:${tenant.id}:${idempotencyKey}`;

  if (parsed.data.event === "order.created") {
    const { order, duplicate } = createOrderRecord({
      tenantId: tenant.id,
      branchId: branch.id,
      orderNumber: parsed.data.order.reference,
      source: "pos",
      externalOrderId: `${parsed.data.provider}:${parsed.data.order.id}`,
      receiptUrl,
    });

    if (duplicate) {
      if (receiptUrl && order.receiptUrl !== receiptUrl) {
        order.receiptUrl = receiptUrl;
        order.updatedAt = new Date().toISOString();
      }
      return NextResponse.json({ ok: true, deduplicated: true, order });
    }

    store.webhookKeys.add(dedupKey);
    publishOrderEvent({
      type: "order.created",
      tenantId: tenant.id,
      branchId: branch.id,
      orderId: order.id,
      order,
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, deduplicated: false, order }, { status: 201 });
  }

  const existingOrder = store.orders.find(
    (item) =>
      item.tenantId === tenant.id &&
      item.externalOrderId === `${parsed.data.provider}:${parsed.data.order.id}`
  );
  if (!existingOrder) {
    return NextResponse.json({ error: "Order not found for POS update" }, { status: 404 });
  }
  if (receiptUrl) existingOrder.receiptUrl = receiptUrl;
  if (store.webhookKeys.has(dedupKey)) {
    return NextResponse.json({ ok: true, deduplicated: true, order: existingOrder });
  }

  const mappedStatus = mapPosStatus(parsed.data.order.status);
  const nowIso = new Date().toISOString();
  existingOrder.status = mappedStatus;
  existingOrder.updatedAt = nowIso;
  if (mappedStatus === "ready") {
    existingOrder.ringCount += 1;
    existingOrder.readyAt = nowIso;
    existingOrder.lastRingAt = nowIso;
  }
  if (mappedStatus === "picked_up") existingOrder.pickedUpAt = nowIso;

  store.webhookKeys.add(dedupKey);
  publishOrderEvent({
    type: mappedStatus === "picked_up" ? "order.picked_up" : "order.updated",
    tenantId: tenant.id,
    branchId: branch.id,
    orderId: existingOrder.id,
    order: existingOrder,
    timestamp: nowIso,
  });

  const iosRegistrations = store.pushRegistrations.filter(
    (registration) =>
      registration.orderId === existingOrder.id &&
      registration.platform === "ios_live_activity" &&
      registration.apnsActivityToken
  );
  for (const registration of iosRegistrations) {
    await sendApnsLiveActivityPush({
      activityPushToken: registration.apnsActivityToken!,
      orderNumber: existingOrder.orderNumber,
      restaurantNameAr: tenant.nameAr,
      status: existingOrder.status,
      ringCount: existingOrder.ringCount,
    });
  }

  appendAudit({
    tenantId: tenant.id,
    actorUserId: null,
    action: `pos.order.updated.${mappedStatus}`,
    resourceType: "order",
    resourceId: existingOrder.id,
    metadata: {
      provider: parsed.data.provider,
      externalOrderId: parsed.data.order.id,
      status: mappedStatus,
      hasElectronicReceipt: Boolean(existingOrder.receiptUrl),
    },
  });

  return NextResponse.json({ ok: true, deduplicated: false, order: existingOrder });
}
