import { NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const plans = getStore().plans
    .filter((plan) => plan.isActive)
    .map((plan) => ({
      id: plan.id,
      code: plan.code,
      nameAr: plan.nameAr,
      nameEn: plan.nameEn,
      priceMonthlyKwd: plan.priceMonthlyKwd,
      priceYearlyKwd: plan.priceYearlyKwd,
      maxBranches: plan.maxBranches,
      maxOrdersDay: plan.maxOrdersDay,
      features: plan.features,
    }));

  return NextResponse.json(
    { plans, currency: "KWD" },
    { headers: { "Cache-Control": "no-store" } }
  );
}
