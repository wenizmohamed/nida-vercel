import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/security";
import { getStore } from "@/lib/store";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  const store = getStore();
  const tenant = session.tenantId
    ? store.tenants.find((t) => t.id === session.tenantId) || null
    : null;
  return NextResponse.json({ authenticated: true, user: session, tenant });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
