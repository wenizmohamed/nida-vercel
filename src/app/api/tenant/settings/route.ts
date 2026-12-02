import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hashPassword } from "@/lib/security";
import { appendAudit, getStore } from "@/lib/store";

const patchBrandingSchema = z.object({
  action: z.literal("branding"),
  tenantId: z.string().optional(),
  nameAr: z.string().min(2).max(120),
  nameEn: z.string().min(2).max(120),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  logoUrl: z.string().max(500).refine(
    (value) => !value || value.startsWith("/") || value.startsWith("https://"),
    "Logo must be an HTTPS URL or an app-relative asset path"
  ).optional().default(""),
  googleReviewUrl: z.string().max(500).refine(
    (value) => !value || value.startsWith("https://"),
    "Google review URL must use HTTPS"
  ).optional().default(""),
  chimePreset: z.enum(["warm_bell", "modern_pulse", "gentle_chime"]).default("warm_bell"),
});

const addBranchSchema = z.object({
  action: z.literal("add_branch"),
  tenantId: z.string().optional(),
  nameAr: z.string().min(2).max(120),
  nameEn: z.string().min(2).max(120),
  city: z.string().min(2).max(80),
});

const addStaffSchema = z.object({
  action: z.literal("add_staff"),
  tenantId: z.string().optional(),
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["branch_manager", "cashier"]),
  branchId: z.string().min(1),
});

const payloadSchema = z.discriminatedUnion("action", [
  patchBrandingSchema,
  addBranchSchema,
  addStaffSchema,
]);

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.role === "cashier") {
    return NextResponse.json({ error: "صلاحيات مدير المطعم مطلوبة" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة", issues: parsed.error.issues }, { status: 400 });
  }

  const store = getStore();
  const tenantId =
    session.role === "super_admin"
      ? parsed.data.tenantId || store.tenants[0]?.id
      : session.tenantId;

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant scope required" }, { status: 403 });
  }

  const tenant = store.tenants.find((t) => t.id === tenantId);
  if (!tenant) {
    return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
  }

  if (parsed.data.action === "branding") {
    tenant.nameAr = parsed.data.nameAr;
    tenant.nameEn = parsed.data.nameEn;
    tenant.accentColor = parsed.data.accentColor;
    tenant.logoUrl = parsed.data.logoUrl;
    tenant.googleReviewUrl = parsed.data.googleReviewUrl;
    tenant.chimePreset = parsed.data.chimePreset;

    appendAudit({
      tenantId,
      actorUserId: session.userId,
      action: "tenant.branding.updated",
      resourceType: "tenant",
      resourceId: tenant.id,
      metadata: { nameAr: tenant.nameAr, accentColor: tenant.accentColor },
    });

    return NextResponse.json({ ok: true, tenant });
  }

  if (parsed.data.action === "add_branch") {
    const slugBase = parsed.data.nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const branch = {
      id: `br-${crypto.randomUUID().slice(0, 8)}`,
      tenantId,
      slug: `${tenant.slug}-${slugBase || "branch"}-${Math.floor(10 + Math.random() * 89)}`,
      nameAr: parsed.data.nameAr,
      nameEn: parsed.data.nameEn,
      city: parsed.data.city,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    store.branches.push(branch);
    appendAudit({
      tenantId,
      actorUserId: session.userId,
      action: "branch.created",
      resourceType: "branch",
      resourceId: branch.id,
      metadata: { nameAr: branch.nameAr, slug: branch.slug },
    });
    return NextResponse.json({ ok: true, branch }, { status: 201 });
  }

  // add_staff
  const staffPayload = parsed.data;
  if (store.users.some((u) => u.email.toLowerCase() === staffPayload.email.toLowerCase())) {
    return NextResponse.json({ error: "البريد الإلكتروني مستخدم مسبقاً" }, { status: 409 });
  }
  const staff = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    tenantId,
    branchId: staffPayload.branchId,
    email: staffPayload.email.toLowerCase(),
    passwordHash: hashPassword(staffPayload.password),
    fullName: staffPayload.fullName,
    role: staffPayload.role,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  store.users.push(staff);
  appendAudit({
    tenantId,
    actorUserId: session.userId,
    action: "staff.created",
    resourceType: "user",
    resourceId: staff.id,
    metadata: { email: staff.email, role: staff.role },
  });
  return NextResponse.json(
    {
      ok: true,
      staff: {
        id: staff.id,
        fullName: staff.fullName,
        email: staff.email,
        role: staff.role,
        branchId: staff.branchId,
        isActive: staff.isActive,
      },
    },
    { status: 201 }
  );
}
