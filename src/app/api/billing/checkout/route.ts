import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";
import { createSubscriptionCheckout } from "@/lib/payments";

const checkoutSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(["monthly", "yearly"]),
  provider: z.enum(["tap_knet", "myfatoorah_knet"]).optional(),
  tenantId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid checkout parameters" }, { status: 400 });
  }

  const store = getStore();
  const tenantId =
    session.role === "super_admin"
      ? parsed.data.tenantId || store.tenants[0]?.id
      : session.tenantId;

  const tenant = store.tenants.find((t) => t.id === tenantId);
  const plan = store.plans.find((p) => p.id === parsed.data.planId);
  if (!tenant || !plan) {
    return NextResponse.json({ error: "Tenant or Plan not found" }, { status: 404 });
  }

  const amountKwd =
    parsed.data.billingCycle === "yearly" ? plan.priceYearlyKwd : plan.priceMonthlyKwd;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  const checkout = await createSubscriptionCheckout({
    tenantId: tenant.id,
    tenantName: tenant.nameEn,
    planCode: plan.code,
    billingCycle: parsed.data.billingCycle,
    amountKwd,
    customerEmail: session.email,
    redirectUrl: `${appUrl}/dashboard?tab=billing`,
    webhookUrl: `${appUrl}/api/billing/checkout`,
    provider: parsed.data.provider,
  });

  // In sandbox simulator mode, activate subscription immediately so client can test end-to-end
  if (checkout.mode === "sandbox_simulator") {
    const nowIso = new Date().toISOString();
    const days = parsed.data.billingCycle === "yearly" ? 365 : 30;
    const sub = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      tenantId: tenant.id,
      planId: plan.id,
      billingCycle: parsed.data.billingCycle,
      status: "active" as const,
      amountKwd,
      provider: checkout.provider,
      providerChargeId: checkout.chargeId,
      currentPeriodStart: nowIso,
      currentPeriodEnd: new Date(Date.now() + days * 86400_000).toISOString(),
      createdAt: nowIso,
    };
    store.subscriptions = store.subscriptions.filter((s) => s.tenantId !== tenant.id);
    store.subscriptions.unshift(sub);
    tenant.planId = plan.id;
    tenant.status = "active";

    appendAudit({
      tenantId: tenant.id,
      actorUserId: session.userId,
      action: "billing.knet.activated",
      resourceType: "subscription",
      resourceId: sub.id,
      metadata: { provider: checkout.provider, amountKwd, mode: checkout.mode },
    });

    return NextResponse.json({ ok: true, checkout, subscription: sub });
  }

  return NextResponse.json({ ok: true, checkout });
}
