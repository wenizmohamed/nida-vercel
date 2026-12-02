import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";

const updatePlanSchema = z.object({
  planId: z.string().min(1),
  priceMonthlyKwd: z.number().min(0),
  priceYearlyKwd: z.number().min(0),
  maxBranches: z.number().int().min(1),
  maxOrdersDay: z.number().int().min(50),
});

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan parameters" }, { status: 400 });
  }

  const store = getStore();
  const plan = store.plans.find((p) => p.id === parsed.data.planId);
  if (!plan) {
    return NextResponse.json({ error: "Plan not found" }, { status: 404 });
  }

  plan.priceMonthlyKwd = parsed.data.priceMonthlyKwd;
  plan.priceYearlyKwd = parsed.data.priceYearlyKwd;
  plan.maxBranches = parsed.data.maxBranches;
  plan.maxOrdersDay = parsed.data.maxOrdersDay;

  appendAudit({
    tenantId: null,
    actorUserId: session.userId,
    action: "admin.plan.updated",
    resourceType: "plan",
    resourceId: plan.id,
    metadata: { priceMonthlyKwd: plan.priceMonthlyKwd, priceYearlyKwd: plan.priceYearlyKwd },
  });

  return NextResponse.json({ ok: true, plan });
}
