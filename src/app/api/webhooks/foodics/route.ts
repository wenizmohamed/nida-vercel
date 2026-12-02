import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyHmacWebhookSignature } from "@/lib/security";
import { appendAudit, createOrderRecord, getStore } from "@/lib/store";
import { publishOrderEvent } from "@/lib/realtime";
import { sendApnsLiveActivityPush } from "@/lib/apns";
import type { OrderStatus } from "@/lib/types";
import { optionalReceiptUrlSchema } from "@/lib/receipts";

const foodicsPayloadSchema = z.object({
  event: z.enum(["order.created", "order.updated"]).default("order.created"),
  business_id: z.string().min(1).optional(),
  branch_id: z.string().min(1).optional(),
  order: z.object({
    id: z.string().min(1),
    reference: z.string().min(1),
    status: z.union([z.number(), z.string()]).optional(),
    receipt_url: optionalReceiptUrlSchema,
    receiptUrl: optionalReceiptUrlSchema,
  }),
  simulate: z.boolean().optional(),
});

function mapFoodicsStatus(raw: number | string | undefined): OrderStatus {
  if (raw === 1 || raw === "pending" || raw === "received") return "received";
  if (raw === 2 || raw === 3 || raw === "active" || raw === "preparing") return "preparing";
  if (raw === 4 || raw === "ready" || raw === "done") return "ready";
  if (raw === 5 || raw === "closed" || raw === "picked_up") return "picked_up";
  if (raw === 6 || raw === "void" || raw === "cancelled") return "cancelled";
  return "received";
}

/**
 * Production Foodics POS Webhook Endpoint:
 * - Verifies HMAC-SHA256 signature (`X-Foodics-Signature`) when secret is configured
 * - Guarantees strict idempotency (`Idempotency-Key` + `(tenantId, externalOrderId)`)
 * - Automatically generates signed HMAC QR token & broadcasts live to Counter Tablet
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = foodicsPayloadSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid Foodics webhook schema", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const receiptUrl = parsed.data.order.receipt_url || parsed.data.order.receiptUrl;
  const demoMode = (process.env.NEXT_PUBLIC_DEMO_MODE || "true") === "true";
  const secret = process.env.FOODICS_WEBHOOK_SECRET || "";
  const isSimulated = Boolean(parsed.data.simulate) && demoMode;
  if (!demoMode && (!secret || secret.startsWith("replace-with-"))) {
    return NextResponse.json({ error: "Foodics webhook secret is not configured" }, { status: 503 });
  }
  if (secret && !secret.startsWith("replace-with-") && !isSimulated) {
    const sig = req.headers.get("x-foodics-signature") || req.headers.get("x-signature");
    if (!verifyHmacWebhookSignature(rawBody, sig, secret)) {
      return NextResponse.json({ error: "Invalid Foodics HMAC signature" }, { status: 401 });
    }
  }

  const store = getStore();
  const idempotencyHeader =
    req.headers.get("idempotency-key") ||
    `${parsed.data.event}:${parsed.data.order.id}:${parsed.data.order.status ?? "init"}`;

  // Match tenant & branch by Foodics IDs. Demo fallback is never allowed in live mode.
  const tenant =
    store.tenants.find((t) => t.foodicsBusinessId === parsed.data.business_id) ||
    (isSimulated ? store.tenants[0] : undefined);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not matched for Foodics business_id" }, { status: 404 });
  }

  const branch =
    store.branches.find(
      (b) => b.tenantId === tenant.id && b.foodicsBranchId === parsed.data.branch_id
    ) || (isSimulated ? store.branches.find((b) => b.tenantId === tenant.id) : undefined);

  if (!branch) {
    return NextResponse.json({ error: "Branch not found for tenant" }, { status: 404 });
  }

  const dedupKey = `foodics:${tenant.id}:${idempotencyHeader}`;

  if (parsed.data.event === "order.created") {
    const { order, duplicate } = createOrderRecord({
      tenantId: tenant.id,
      branchId: branch.id,
      orderNumber: parsed.data.order.reference,
      source: "foodics",
      externalOrderId: parsed.data.order.id,
      receiptUrl,
    });

    if (duplicate) {
      if (receiptUrl && order.receiptUrl !== receiptUrl) {
        order.receiptUrl = receiptUrl;
        order.updatedAt = new Date().toISOString();
      }
      return NextResponse.json({
        ok: true,
        deduplicated: true,
        message: "Duplicate Foodics webhook ignored cleanly",
        order,
      });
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

  // order.updated
  const existingOrder = store.orders.find(
    (o) => o.tenantId === tenant.id && o.externalOrderId === parsed.data.order.id
  );
  if (!existingOrder) {
    return NextResponse.json({ error: "Order not found for Foodics update" }, { status: 404 });
  }

  if (receiptUrl) {
    existingOrder.receiptUrl = receiptUrl;
  }

  if (store.webhookKeys.has(dedupKey)) {
    return NextResponse.json({ ok: true, deduplicated: true, order: existingOrder });
  }

  const mappedStatus = mapFoodicsStatus(parsed.data.order.status);
  const nowIso = new Date().toISOString();
  existingOrder.status = mappedStatus;
  existingOrder.updatedAt = nowIso;
  if (mappedStatus === "ready") {
    existingOrder.ringCount += 1;
    existingOrder.readyAt = nowIso;
    existingOrder.lastRingAt = nowIso;
  }
  if (mappedStatus === "picked_up") {
    existingOrder.pickedUpAt = nowIso;
  }

  store.webhookKeys.add(dedupKey);
  publishOrderEvent({
    type: mappedStatus === "picked_up" ? "order.picked_up" : "order.updated",
    tenantId: tenant.id,
    branchId: branch.id,
    orderId: existingOrder.id,
    order: existingOrder,
    timestamp: nowIso,
  });

  // Trigger APNs Live Activity updates if iOS devices are listening
  const iosRegs = store.pushRegistrations.filter(
    (r) => r.orderId === existingOrder.id && r.platform === "ios_live_activity" && r.apnsActivityToken
  );
  for (const reg of iosRegs) {
    await sendApnsLiveActivityPush({
      activityPushToken: reg.apnsActivityToken!,
      orderNumber: existingOrder.orderNumber,
      restaurantNameAr: tenant.nameAr,
      status: existingOrder.status,
      ringCount: existingOrder.ringCount,
    });
  }

  appendAudit({
    tenantId: tenant.id,
    actorUserId: null,
    action: `foodics.order.updated.${mappedStatus}`,
    resourceType: "order",
    resourceId: existingOrder.id,
    metadata: {
      externalOrderId: parsed.data.order.id,
      status: mappedStatus,
      hasElectronicReceipt: Boolean(existingOrder.receiptUrl),
    },
  });

  return NextResponse.json({ ok: true, deduplicated: false, order: existingOrder });
}
