import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/security";
import { createOrderRecord, getNextOrderNumber, getStore } from "@/lib/store";
import { publishOrderEvent } from "@/lib/realtime";
import { optionalReceiptUrlSchema } from "@/lib/receipts";

const createOrderSchema = z.object({
  branchId: z.string().min(1).optional(),
  orderNumber: z.string().min(1).max(30).optional(),
  tenantId: z.string().optional(),
  receiptUrl: optionalReceiptUrlSchema,
});

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const reqTenantId = req.nextUrl.searchParams.get("tenantId");
  const effectiveTenantId =
    session.role === "super_admin" ? reqTenantId || session.tenantId || store.tenants[0]?.id : session.tenantId;

  if (!effectiveTenantId) {
    return NextResponse.json({ error: "Tenant scope required" }, { status: 403 });
  }

  // Strict multi-tenant isolation: non-super-admins can NEVER query another tenant
  if (session.role !== "super_admin" && reqTenantId && reqTenantId !== session.tenantId) {
    return NextResponse.json({ error: "Forbidden: cross-tenant access blocked" }, { status: 403 });
  }

  const tenant = store.tenants.find((t) => t.id === effectiveTenantId) || null;
  const branches = store.branches.filter((b) => b.tenantId === effectiveTenantId);
  const orders = store.orders.filter((o) => o.tenantId === effectiveTenantId);
  const reviews = store.reviews.filter((r) => r.tenantId === effectiveTenantId);
  const staff = store.users
    .filter((u) => u.tenantId === effectiveTenantId)
    .map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      branchId: u.branchId,
      isActive: u.isActive,
    }));

  const subscription =
    store.subscriptions.find((s) => s.tenantId === effectiveTenantId) || null;
  const plan = tenant ? store.plans.find((p) => p.id === tenant.planId) || null : null;

  return NextResponse.json({
    tenant,
    plan,
    subscription,
    branches,
    orders,
    reviews,
    staff,
    plans: store.plans,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الطلب غير صالحة" }, { status: 400 });
  }

  const store = getStore();
  const tenantId =
    session.role === "super_admin"
      ? parsed.data.tenantId || store.tenants[0]?.id
      : session.tenantId;

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant scope required" }, { status: 403 });
  }

  const tenantBranches = store.branches.filter((b) => b.tenantId === tenantId);
  const branch =
    tenantBranches.find((b) => b.id === parsed.data.branchId) || tenantBranches[0];
  if (!branch) {
    return NextResponse.json({ error: "لا يوجد فرع مفعّل لهذا المطعم" }, { status: 400 });
  }

  const orderNumber = parsed.data.orderNumber?.trim() || getNextOrderNumber(tenantId);
  const { order } = createOrderRecord({
    tenantId,
    branchId: branch.id,
    orderNumber,
    source: "manual",
    receiptUrl: parsed.data.receiptUrl,
    actorUserId: session.userId,
  });

  publishOrderEvent({
    type: "order.created",
    tenantId,
    branchId: branch.id,
    orderId: order.id,
    order,
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json({ ok: true, order }, { status: 201 });
}
