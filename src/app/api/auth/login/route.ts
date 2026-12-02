import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { appendAudit, getStore } from "@/lib/store";
import { setSessionCookie, verifyPassword } from "@/lib/security";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1).optional(),
  demoQuickLogin: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الدخول غير صالحة" }, { status: 400 });
    }

    const store = getStore();
    const user = store.users.find(
      (u) => u.email.toLowerCase() === parsed.data.email.toLowerCase() && u.isActive
    );
    if (!user) {
      return NextResponse.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, { status: 401 });
    }

    const demoAllowed = (process.env.NEXT_PUBLIC_DEMO_MODE || "true") === "true";
    const passValid =
      (parsed.data.demoQuickLogin && demoAllowed) ||
      (parsed.data.password ? verifyPassword(parsed.data.password, user.passwordHash) : false);

    if (!passValid) {
      return NextResponse.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" }, { status: 401 });
    }

    const sessionUser = {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      tenantId: user.tenantId,
      branchId: user.branchId,
    };

    await setSessionCookie(sessionUser);
    appendAudit({
      tenantId: user.tenantId,
      actorUserId: user.id,
      action: "auth.login",
      resourceType: "user",
      resourceId: user.id,
      metadata: { role: user.role, demoQuickLogin: Boolean(parsed.data.demoQuickLogin) },
    });

    return NextResponse.json({ ok: true, user: sessionUser });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Login failed" },
      { status: 500 }
    );
  }
}
