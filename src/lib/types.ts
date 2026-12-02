export type Role = "super_admin" | "restaurant_owner" | "branch_manager" | "cashier";

export type OrderStatus = "received" | "preparing" | "ready" | "picked_up" | "cancelled";

export interface Plan {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  priceMonthlyKwd: number;
  priceYearlyKwd: number;
  maxBranches: number;
  maxOrdersDay: number;
  features: string[];
  isActive: boolean;
}

export interface Tenant {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  logoUrl: string;
  accentColor: string;
  googleReviewUrl: string;
  chimePreset: "warm_bell" | "modern_pulse" | "gentle_chime";
  status: "active" | "suspended" | "trial";
  planId: string;
  foodicsBusinessId?: string;
  createdAt: string;
}

export interface Branch {
  id: string;
  tenantId: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  city: string;
  foodicsBranchId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  tenantId: string | null;
  branchId: string | null;
  email: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Subscription {
  id: string;
  tenantId: string;
  planId: string;
  billingCycle: "monthly" | "yearly";
  status: "active" | "past_due" | "cancelled" | "trialing";
  amountKwd: number;
  provider: "tap_knet" | "myfatoorah_knet";
  providerChargeId: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  createdAt: string;
}

export interface Order {
  id: string;
  tenantId: string;
  branchId: string;
  orderNumber: string;
  source: "manual" | "foodics" | "pos";
  externalOrderId?: string;
  /** Optional electronic invoice URL supplied by the POS. Empty when the POS does not expose one. */
  receiptUrl?: string;
  status: OrderStatus;
  qrNonce: string;
  qrToken: string;
  qrExpiresAt: string;
  ringCount: number;
  lastRingAt?: string;
  readyAt?: string;
  pickedUpAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PushRegistration {
  id: string;
  orderId: string;
  tenantId: string;
  platform: "ios_live_activity" | "web_push";
  apnsActivityToken?: string;
  webPushEndpoint?: string;
  webPushP256dh?: string;
  webPushAuth?: string;
  createdAt: string;
}

export interface CustomerReview {
  id: string;
  orderId: string;
  orderNumber: string;
  tenantId: string;
  branchId: string;
  sentiment: "positive" | "negative";
  comment: string;
  routedToGoogle: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  tenantId: string | null;
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface SessionUser {
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  tenantId: string | null;
  branchId: string | null;
}
