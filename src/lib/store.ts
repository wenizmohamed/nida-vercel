import crypto from "crypto";
import type {
  AuditLog,
  Branch,
  CustomerReview,
  Order,
  OrderStatus,
  Plan,
  PushRegistration,
  Subscription,
  Tenant,
  User,
} from "./types";
import { getQrTtlSeconds, hashPassword, signOrderQrToken } from "./security";

export interface StoreState {
  plans: Plan[];
  tenants: Tenant[];
  branches: Branch[];
  users: User[];
  subscriptions: Subscription[];
  orders: Order[];
  pushRegistrations: PushRegistration[];
  reviews: CustomerReview[];
  webhookKeys: Set<string>;
  auditLogs: AuditLog[];
}

const globalForStore = globalThis as unknown as { __baldourStore?: StoreState };

function makeOrder(params: {
  id: string;
  tenantId: string;
  branchId: string;
  orderNumber: string;
  source: "manual" | "foodics" | "pos";
  externalOrderId?: string;
  receiptUrl?: string;
  status: OrderStatus;
  createdMinutesAgo?: number;
}): Order {
  const created = new Date(Date.now() - (params.createdMinutesAgo || 0) * 60_000);
  const expiresEpoch = Math.floor(Date.now() / 1000) + getQrTtlSeconds();
  const qrNonce = crypto.randomBytes(8).toString("hex");
  const qrToken = signOrderQrToken({
    oid: params.id,
    tid: params.tenantId,
    n: qrNonce,
    exp: expiresEpoch,
  });

  return {
    id: params.id,
    tenantId: params.tenantId,
    branchId: params.branchId,
    orderNumber: params.orderNumber,
    source: params.source,
    externalOrderId: params.externalOrderId,
    receiptUrl: params.receiptUrl,
    status: params.status,
    qrNonce,
    qrToken,
    qrExpiresAt: new Date(expiresEpoch * 1000).toISOString(),
    ringCount: params.status === "ready" ? 1 : 0,
    lastRingAt: params.status === "ready" ? new Date().toISOString() : undefined,
    readyAt: params.status === "ready" || params.status === "picked_up" ? new Date().toISOString() : undefined,
    pickedUpAt: params.status === "picked_up" ? new Date().toISOString() : undefined,
    createdAt: created.toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function createInitialState(): StoreState {
  const nowIso = new Date().toISOString();
  const nextMonthIso = new Date(Date.now() + 30 * 86400_000).toISOString();
  const nextYearIso = new Date(Date.now() + 365 * 86400_000).toISOString();

  const plans: Plan[] = [
    {
      id: "plan-starter",
      code: "starter",
      nameAr: "باقة البداية",
      nameEn: "Starter",
      priceMonthlyKwd: 19,
      priceYearlyKwd: 190,
      maxBranches: 1,
      maxOrdersDay: 400,
      features: ["فرع واحد", "QR فريد وتنبيه فوري", "لوحة تحكم وتقارير يومية"],
      isActive: true,
    },
    {
      id: "plan-growth",
      code: "growth",
      nameAr: "باقة النمو (الأكثر طلباً)",
      nameEn: "Growth Pro",
      priceMonthlyKwd: 45,
      priceYearlyKwd: 450,
      maxBranches: 5,
      maxOrdersDay: 3000,
      features: [
        "حتى 5 فروع",
        "App Clip + Live Activities لشاشة قفل الآيفون",
        "ربط Foodics POS التلقائي",
        "فلتر تقييمات خرائط جوجل الذكي",
      ],
      isActive: true,
    },
    {
      id: "plan-enterprise",
      code: "enterprise",
      nameAr: "باقة السلاسل والمجموعات",
      nameEn: "Enterprise",
      priceMonthlyKwd: 110,
      priceYearlyKwd: 1100,
      maxBranches: 50,
      maxOrdersDay: 50000,
      features: [
        "فروع غير محدودة",
        "هوية مخصصة كاملة White-Label",
        "دعم أولوية وربط API مخصص",
        "نسخ احتياطي يومي مخصص",
      ],
      isActive: true,
    },
  ];

  const tenants: Tenant[] = [
    {
      id: "ten-ghaymah",
      slug: "ghaymah-coffee",
      nameAr: "مقهى غيمة المختص",
      nameEn: "Ghaymah Specialty Coffee",
      logoUrl: "",
      accentColor: "#0F766E",
      googleReviewUrl: "https://maps.google.com/?q=Ghaymah+Specialty+Coffee+Kuwait",
      chimePreset: "warm_bell",
      status: "active",
      planId: "plan-growth",
      foodicsBusinessId: "fd_biz_ghaymah_01",
      createdAt: nowIso,
    },
    {
      id: "ten-cinnamor",
      slug: "cinnamor-narjis",
      nameAr: "سينامور النرجس",
      nameEn: "Cinnamor Al-Narjis",
      logoUrl: "",
      accentColor: "#B45309",
      googleReviewUrl: "https://maps.google.com/?q=Cinnamor+Cafe",
      chimePreset: "modern_pulse",
      status: "active",
      planId: "plan-enterprise",
      foodicsBusinessId: "fd_biz_cinnamor_02",
      createdAt: nowIso,
    },
    {
      id: "ten-qamar",
      slug: "qamar-bakery",
      nameAr: "مخبز ومحمصة قمر",
      nameEn: "Qamar Bakery & Roastery",
      logoUrl: "",
      accentColor: "#1D4ED8",
      googleReviewUrl: "https://maps.google.com/?q=Qamar+Bakery+Kuwait",
      chimePreset: "gentle_chime",
      status: "trial",
      planId: "plan-starter",
      createdAt: nowIso,
    },
  ];

  const branches: Branch[] = [
    {
      id: "br-ghaymah-salmiya",
      tenantId: "ten-ghaymah",
      slug: "ghaymah-salmiya",
      nameAr: "فرع السالمية - الكاونتر الرئيسي",
      nameEn: "Salmiya Main Counter",
      city: "الكويت",
      foodicsBranchId: "fd_br_ghaymah_salmiya",
      isActive: true,
      createdAt: nowIso,
    },
    {
      id: "br-ghaymah-avenues",
      tenantId: "ten-ghaymah",
      slug: "ghaymah-avenues",
      nameAr: "فرع الأفنيوز - المرحلة الرابعة",
      nameEn: "The Avenues Phase 4",
      city: "الكويت",
      foodicsBranchId: "fd_br_ghaymah_avenues",
      isActive: true,
      createdAt: nowIso,
    },
    {
      id: "br-cinnamor-narjis",
      tenantId: "ten-cinnamor",
      slug: "cinnamor-narjis-main",
      nameAr: "فرع النرجس - البوابة الشرقية",
      nameEn: "Al-Narjis Main",
      city: "الرياض",
      foodicsBranchId: "fd_br_cinnamor_01",
      isActive: true,
      createdAt: nowIso,
    },
    {
      id: "br-qamar-shamiya",
      tenantId: "ten-qamar",
      slug: "qamar-shamiya",
      nameAr: "فرع الشامية",
      nameEn: "Shamiya Branch",
      city: "الكويت",
      isActive: true,
      createdAt: nowIso,
    },
  ];

  const defaultPass = hashPassword("Baldour@2026!");

  const users: User[] = [
    {
      id: "usr-super-admin",
      tenantId: null,
      branchId: null,
      email: "admin@baldour.app",
      passwordHash: defaultPass,
      fullName: "حمد - مالك منصة BALDOUR",
      role: "super_admin",
      isActive: true,
      createdAt: nowIso,
    },
    {
      id: "usr-ghaymah-owner",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      email: "owner@ghaymah.kw",
      passwordHash: defaultPass,
      fullName: "خالد العتيبي - مدير مقهى غيمة",
      role: "restaurant_owner",
      isActive: true,
      createdAt: nowIso,
    },
    {
      id: "usr-ghaymah-cashier",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      email: "cashier@ghaymah.kw",
      passwordHash: defaultPass,
      fullName: "سالم - كاشير السالمية",
      role: "cashier",
      isActive: true,
      createdAt: nowIso,
    },
    {
      id: "usr-cinnamor-owner",
      tenantId: "ten-cinnamor",
      branchId: "br-cinnamor-narjis",
      email: "owner@cinnamor.sa",
      passwordHash: defaultPass,
      fullName: "فهد الدوسري - مدير سينامور",
      role: "restaurant_owner",
      isActive: true,
      createdAt: nowIso,
    },
  ];

  const subscriptions: Subscription[] = [
    {
      id: "sub-01",
      tenantId: "ten-ghaymah",
      planId: "plan-growth",
      billingCycle: "yearly",
      status: "active",
      amountKwd: 450,
      provider: "tap_knet",
      providerChargeId: "chg_knet_994821",
      currentPeriodStart: nowIso,
      currentPeriodEnd: nextYearIso,
      createdAt: nowIso,
    },
    {
      id: "sub-02",
      tenantId: "ten-cinnamor",
      planId: "plan-enterprise",
      billingCycle: "monthly",
      status: "active",
      amountKwd: 110,
      provider: "myfatoorah_knet",
      providerChargeId: "mf_knet_441092",
      currentPeriodStart: nowIso,
      currentPeriodEnd: nextMonthIso,
      createdAt: nowIso,
    },
    {
      id: "sub-03",
      tenantId: "ten-qamar",
      planId: "plan-starter",
      billingCycle: "monthly",
      status: "trialing",
      amountKwd: 19,
      provider: "tap_knet",
      providerChargeId: "trial_auto_003",
      currentPeriodStart: nowIso,
      currentPeriodEnd: nextMonthIso,
      createdAt: nowIso,
    },
  ];

  const orders: Order[] = [
    makeOrder({
      id: "ord-511-ghaymah",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      orderNumber: "511",
      source: "foodics",
      externalOrderId: "fd_ord_880511",
      receiptUrl: "/receipt/demo-511",
      status: "preparing",
      createdMinutesAgo: 3,
    }),
    makeOrder({
      id: "ord-510-ghaymah",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      orderNumber: "510",
      source: "manual",
      status: "ready",
      createdMinutesAgo: 6,
    }),
    makeOrder({
      id: "ord-509-ghaymah",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      orderNumber: "509",
      source: "foodics",
      externalOrderId: "fd_ord_880509",
      status: "picked_up",
      createdMinutesAgo: 18,
    }),
    makeOrder({
      id: "ord-47-cinnamor",
      tenantId: "ten-cinnamor",
      branchId: "br-cinnamor-narjis",
      orderNumber: "47",
      source: "foodics",
      externalOrderId: "fd_ord_990047",
      status: "received",
      createdMinutesAgo: 2,
    }),
  ];

  const reviews: CustomerReview[] = [
    {
      id: "rev-01",
      orderId: "ord-509-ghaymah",
      orderNumber: "509",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      sentiment: "positive",
      comment: "القهوة لذيذة جداً والنداء على الآيفون سريع ومميز!",
      routedToGoogle: true,
      createdAt: new Date(Date.now() - 12 * 60_000).toISOString(),
    },
    {
      id: "rev-02",
      orderId: "ord-509-ghaymah",
      orderNumber: "504",
      tenantId: "ten-ghaymah",
      branchId: "br-ghaymah-salmiya",
      sentiment: "negative",
      comment: "الطلب تأخر قليلاً وقت الزحمة لكن الطعم ممتاز - يفضل زيادة موظف تحضير.",
      routedToGoogle: false,
      createdAt: new Date(Date.now() - 55 * 60_000).toISOString(),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      id: "aud-01",
      tenantId: "ten-ghaymah",
      actorUserId: "usr-ghaymah-owner",
      action: "order.created.foodics",
      resourceType: "order",
      resourceId: "ord-511-ghaymah",
      metadata: { orderNumber: "511", source: "foodics", idempotent: true },
      createdAt: nowIso,
    },
    {
      id: "aud-02",
      tenantId: "ten-ghaymah",
      actorUserId: null,
      action: "subscription.knet.active",
      resourceType: "subscription",
      resourceId: "sub-01",
      metadata: { provider: "tap_knet", amountKwd: 450 },
      createdAt: nowIso,
    },
  ];

  return {
    plans,
    tenants,
    branches,
    users,
    subscriptions,
    orders,
    pushRegistrations: [],
    reviews,
    webhookKeys: new Set(["foodics:fd_ord_880511", "foodics:fd_ord_880509", "foodics:fd_ord_990047"]),
    auditLogs,
  };
}

export function getStore(): StoreState {
  if (!globalForStore.__baldourStore) {
    globalForStore.__baldourStore = createInitialState();
  }
  return globalForStore.__baldourStore;
}

export function appendAudit(entry: Omit<AuditLog, "id" | "createdAt">): AuditLog {
  const store = getStore();
  const log: AuditLog = {
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    ...entry,
    createdAt: new Date().toISOString(),
  };
  store.auditLogs.unshift(log);
  if (store.auditLogs.length > 500) store.auditLogs.pop();
  return log;
}

export function createOrderRecord(params: {
  tenantId: string;
  branchId: string;
  orderNumber: string;
  source: "manual" | "foodics" | "pos";
  externalOrderId?: string;
  receiptUrl?: string;
  actorUserId?: string | null;
}): { order: Order; duplicate: boolean } {
  const store = getStore();

  // Strict Foodics / POS deduplication by (tenantId, externalOrderId)
  if (params.externalOrderId) {
    const existing = store.orders.find(
      (o) => o.tenantId === params.tenantId && o.externalOrderId === params.externalOrderId
    );
    if (existing) {
      return { order: existing, duplicate: true };
    }
  }

  const order = makeOrder({
    id: `ord-${crypto.randomUUID().slice(0, 12)}`,
    tenantId: params.tenantId,
    branchId: params.branchId,
    orderNumber: params.orderNumber,
    source: params.source,
    externalOrderId: params.externalOrderId,
    receiptUrl: params.receiptUrl,
    status: "received",
    createdMinutesAgo: 0,
  });

  store.orders.unshift(order);
  appendAudit({
    tenantId: params.tenantId,
    actorUserId: params.actorUserId ?? null,
    action: `order.created.${params.source}`,
    resourceType: "order",
    resourceId: order.id,
    metadata: {
      orderNumber: order.orderNumber,
      branchId: order.branchId,
      externalOrderId: params.externalOrderId || null,
      hasElectronicReceipt: Boolean(params.receiptUrl),
    },
  });

  return { order, duplicate: false };
}

export function getNextOrderNumber(tenantId: string): string {
  const store = getStore();
  const nums = store.orders
    .filter((o) => o.tenantId === tenantId)
    .map((o) => Number.parseInt(o.orderNumber.replace(/\D/g, ""), 10))
    .filter((n) => Number.isFinite(n));
  const maxNum = nums.length ? Math.max(...nums) : 500;
  return String(maxNum + 1);
}
