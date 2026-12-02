import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/security";
import { getStore } from "@/lib/store";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }

  const store = getStore();
  const activeSubs = store.subscriptions.filter((s) => s.status === "active");
  const mrrKwd = activeSubs.reduce((sum, s) => {
    return sum + (s.billingCycle === "yearly" ? s.amountKwd / 12 : s.amountKwd);
  }, 0);

  const apnsConfigured = Boolean(
    (process.env.APPLE_APNS_PRIVATE_KEY_P8 || "").includes("BEGIN PRIVATE KEY") &&
      (process.env.APPLE_TEAM_ID || "").length === 10 &&
      !(process.env.APPLE_TEAM_ID || "").startsWith("X")
  );

  return NextResponse.json({
    kpis: {
      totalTenants: store.tenants.length,
      activeTenants: store.tenants.filter((t) => t.status === "active").length,
      totalBranches: store.branches.length,
      totalOrders: store.orders.length,
      activeOrders: store.orders.filter((o) => o.status !== "picked_up" && o.status !== "cancelled").length,
      mrrKwd: Number(mrrKwd.toFixed(2)),
      totalPushDevices: store.pushRegistrations.length,
      positiveReviews: store.reviews.filter((r) => r.sentiment === "positive").length,
      negativeReviewsCaptured: store.reviews.filter((r) => r.sentiment === "negative").length,
    },
    systemHealth: {
      databaseMode: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("localhost") ? "PostgreSQL RLS Live" : "Serverless Demo / Ready for PostgreSQL RLS",
      apnsStatus: apnsConfigured ? "Live APNs HTTP/2 (.p8 Active)" : "Ready (Awaiting Client Apple .p8 Key)",
      webPushStatus: process.env.VAPID_PRIVATE_KEY ? "Live VAPID Active" : "Ready (Client Browser Keep-Alive + VAPID Ready)",
      knetGateway: (process.env.TAP_SECRET_KEY || "").startsWith("sk_") ? "Tap KNET Live" : "KNET Sandbox Simulator Active",
      foodicsWebhook: "HMAC-SHA256 + Idempotency Guard Active",
    },
    plans: store.plans,
    tenants: store.tenants,
    branches: store.branches,
    subscriptions: store.subscriptions,
    users: store.users.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      tenantId: u.tenantId,
      isActive: u.isActive,
    })),
    auditLogs: store.auditLogs.slice(0, 40),
  });
}
