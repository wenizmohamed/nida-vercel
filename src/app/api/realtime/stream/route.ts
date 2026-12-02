import { NextRequest } from "next/server";
import { getSessionUser, verifyOrderQrToken } from "@/lib/security";
import { getStore } from "@/lib/store";
import { subscribeChannel } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const orderToken = req.nextUrl.searchParams.get("orderToken");
  const branchSlug = req.nextUrl.searchParams.get("branchSlug");
  const tenantScope = req.nextUrl.searchParams.get("tenant");

  let channel: string | null = null;
  const store = getStore();

  if (orderToken) {
    const v = verifyOrderQrToken(orderToken);
    if (!v.valid) {
      return new Response("Invalid token", { status: 401 });
    }
    channel = `order:${v.payload.oid}`;
  } else if (branchSlug) {
    const branch = store.branches.find((b) => b.slug === branchSlug);
    if (!branch) {
      return new Response("Branch not found", { status: 404 });
    }
    channel = `branch:${branch.id}`;
  } else if (tenantScope) {
    const session = await getSessionUser();
    if (!session) return new Response("Unauthorized", { status: 401 });
    const tid = session.role === "super_admin" ? tenantScope : session.tenantId;
    if (!tid) return new Response("Forbidden", { status: 403 });
    channel = `tenant:${tid}`;
  } else {
    return new Response("Missing stream target", { status: 400 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`event: connected\ndata: ${JSON.stringify({ channel })}\n\n`));

      cleanup = subscribeChannel(channel!, (ev) => {
        try {
          controller.enqueue(
            encoder.encode(`event: order\ndata: ${JSON.stringify(ev)}\n\n`)
          );
        } catch {
          // stream closed
        }
      });

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping ${Date.now()}\n\n`));
        } catch {
          if (heartbeat) clearInterval(heartbeat);
        }
      }, 15_000);
    },
    cancel() {
      if (cleanup) cleanup();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
