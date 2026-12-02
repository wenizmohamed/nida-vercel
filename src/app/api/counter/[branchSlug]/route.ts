import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ branchSlug: string }> }
) {
  const { branchSlug } = await context.params;
  const store = getStore();
  const branch = store.branches.find((b) => b.slug === branchSlug);
  if (!branch) {
    return NextResponse.json({ error: "Branch not found" }, { status: 404 });
  }
  const tenant = store.tenants.find((t) => t.id === branch.tenantId);
  const activeOrders = store.orders
    .filter((o) => o.branchId === branch.id && o.status !== "picked_up" && o.status !== "cancelled")
    .slice(0, 12);

  return NextResponse.json({
    branch: {
      id: branch.id,
      slug: branch.slug,
      nameAr: branch.nameAr,
      nameEn: branch.nameEn,
      city: branch.city,
    },
    restaurant: {
      nameAr: tenant?.nameAr || "BALDOUR",
      nameEn: tenant?.nameEn || "BALDOUR",
      logoUrl: tenant?.logoUrl || "",
      accentColor: tenant?.accentColor || "#0F766E",
    },
    latestOrder: activeOrders[0] || null,
    activeOrders,
  });
}
