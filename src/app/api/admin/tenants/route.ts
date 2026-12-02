import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hashPassword } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";

const createTenantSchema = z.object({
  nameAr: z.string().min(2).max(120),
  nameEn: z.string().min(2).max(120),
  city: z.string().min(2).max(80).default("الكويت"),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#0F766E"),
  planId: z.string().min(1).default("plan-growth"),
  ownerEmail: z.string().email(),
  ownerName: z.string().min(2).max(120),
});

const patchTenantSchema = z.object({
  tenantId: z.string().min(1),
  status: z.enum(["active", "suspended", "trial"]).optional(),
  planId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createTenantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات المطعم غير صالحة", issues: parsed.error.issues }, { status: 400 });
  }

  const store = getStore();
  if (store.users.some((u) => u.email.toLowerCase() === parsed.data.ownerEmail.toLowerCase())) {
    return NextResponse.json({ error: "البريد الإلكتروني للمالك مسجل مسبقاً" }, { status: 409 });
  }

  const nowIso = new Date().toISOString();
  const slug =
    parsed.data.nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Math.floor(10 + Math.random() * 89);

  const tenant = {
    id: `ten-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    nameAr: parsed.data.nameAr,
    nameEn: parsed.data.nameEn,
    logoUrl: "",
    accentColor: parsed.data.accentColor,
    googleReviewUrl: "",
    chimePreset: "warm_bell" as const,
    status: "active" as const,
    planId: parsed.data.planId,
    createdAt: nowIso,
  };

  const branch = {
    id: `br-${crypto.randomUUID().slice(0, 8)}`,
    tenantId: tenant.id,
    slug: `${slug}-main`,
    nameAr: `الفرع الرئيسي - ${parsed.data.city}`,
    nameEn: `Main Branch - ${parsed.data.city}`,
    city: parsed.data.city,
    isActive: true,
    createdAt: nowIso,
  };

  const owner = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    tenantId: tenant.id,
    branchId: branch.id,
    email: parsed.data.ownerEmail.toLowerCase(),
    passwordHash: hashPassword("Baldour@2026!"),
    fullName: parsed.data.ownerName,
    role: "restaurant_owner" as const,
    isActive: true,
    createdAt: nowIso,
  };

  const plan = store.plans.find((p) => p.id === parsed.data.planId) || store.plans[0];
  const sub = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    tenantId: tenant.id,
    planId: plan.id,
    billingCycle: "monthly" as const,
    status: "active" as const,
    amountKwd: plan.priceMonthlyKwd,
    provider: "tap_knet" as const,
    providerChargeId: `knet_init_${Date.now()}`,
    currentPeriodStart: nowIso,
    currentPeriodEnd: new Date(Date.now() + 30 * 86400_000).toISOString(),
    createdAt: nowIso,
  };

  store.tenants.unshift(tenant);
  store.branches.push(branch);
  store.users.push(owner);
  store.subscriptions.unshift(sub);

  appendAudit({
    tenantId: tenant.id,
    actorUserId: session.userId,
    action: "admin.tenant.created",
    resourceType: "tenant",
    resourceId: tenant.id,
    metadata: { nameAr: tenant.nameAr, planId: plan.id },
  });

  return NextResponse.json({ ok: true, tenant, branch, subscription: sub }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = patchTenantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
  }

  const store = getStore();
  const tenant = store.tenants.find((t) => t.id === parsed.data.tenantId);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  if (parsed.data.status) tenant.status = parsed.data.status;
  if (parsed.data.planId) tenant.planId = parsed.data.planId;

  appendAudit({
    tenantId: tenant.id,
    actorUserId: session.userId,
    action: "admin.tenant.updated",
    resourceType: "tenant",
    resourceId: tenant.id,
    metadata: { status: tenant.status, planId: tenant.planId },
  });

  return NextResponse.json({ ok: true, tenant });
}
