import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { appendAudit, getStore } from "@/lib/store";
import { sendApnsLiveActivityPush } from "@/lib/apns";

export const dynamic = "force-dynamic";

interface PushSub {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

interface RoomState {
  sid: string;
  seq: number;
  ringSeq: number;
  paired: boolean;
  pairedCount: number;
  tenant: {
    shortName?: string;
    name?: string;
    branch?: string;
    color?: string;
    logoDataUri?: string;
  } | null;
  order: { id?: string; status?: string; ringCount?: number; receiptUrl?: string; items?: string } | null;
  events: Array<Record<string, unknown>>;
  pushSubs: PushSub[];
  updatedAt: number;
}

const g = globalThis as unknown as { __BALDOUR_PROD_ROOMS?: Map<string, RoomState> };
const rooms = g.__BALDOUR_PROD_ROOMS || (g.__BALDOUR_PROD_ROOMS = new Map<string, RoomState>());

function b64u(buf: Buffer | string): string {
  return Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

// Deterministic P-256 VAPID Keypair (RFC 8291 Zero-Dependency Web Push)
const vapidEcdh = crypto.createECDH("prime256v1");
vapidEcdh.setPrivateKey(
  crypto.createHash("sha256").update(process.env.VAPID_PRIVATE_KEY || "BALDOUR_CLOUD_V5_VAPID_SECRET_2026").digest()
);
const VAPID_PUB_RAW = vapidEcdh.getPublicKey();
const VAPID_PRIV_RAW = vapidEcdh.getPrivateKey();
const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || b64u(VAPID_PUB_RAW);

const VAPID_PRIV_KEY_OBJ = crypto.createPrivateKey({
  key: {
    kty: "EC",
    crv: "P-256",
    x: b64u(VAPID_PUB_RAW.subarray(1, 33)),
    y: b64u(VAPID_PUB_RAW.subarray(33, 65)),
    d: b64u(VAPID_PRIV_RAW),
  },
  format: "jwk",
});

function makeVapidAuthHeader(endpoint: string): string {
  const u = new URL(endpoint);
  const aud = `${u.protocol}//${u.host}`;
  const header = b64u(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const payload = b64u(
    JSON.stringify({
      aud,
      exp: Math.floor(Date.now() / 1000) + 12 * 3600,
      sub: process.env.VAPID_SUBJECT || "mailto:alerts@baldour.app",
    })
  );
  const signingInput = `${header}.${payload}`;
  const sig = crypto.sign("sha256", Buffer.from(signingInput), {
    key: VAPID_PRIV_KEY_OBJ,
    dsaEncoding: "ieee-p1363",
  });
  return `vapid t=${signingInput}.${b64u(sig)}, k=${VAPID_PUBLIC_KEY}`;
}

function encryptWebPushPayload(subscription: PushSub, plaintextUtf8: string): Buffer {
  const uaPub = Buffer.from(subscription.keys.p256dh, "base64url");
  const authSecret = Buffer.from(subscription.keys.auth, "base64url");

  const asEcdh = crypto.createECDH("prime256v1");
  const asPub = asEcdh.generateKeys();
  const sharedSecret = asEcdh.computeSecret(uaPub);

  const salt = crypto.randomBytes(16);
  const keyInfo = Buffer.concat([Buffer.from("WebPush: info\0"), uaPub, asPub]);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", sharedSecret, authSecret, keyInfo, 32));
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0"), 12));

  const plainBuf = Buffer.concat([Buffer.from(plaintextUtf8, "utf8"), Buffer.from([2])]);
  const cipher = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const enc = Buffer.concat([cipher.update(plainBuf), cipher.final(), cipher.getAuthTag()]);

  const rsBuf = Buffer.alloc(4);
  rsBuf.writeUInt32BE(4096, 0);
  const header = Buffer.concat([salt, rsBuf, Buffer.from([asPub.length]), asPub]);
  return Buffer.concat([header, enc]);
}

async function dispatchRoomWebPush(room: RoomState): Promise<number> {
  if (!room.pushSubs.length) return 0;
  const ordId = room.order?.id || "511";
  const storeName = room.tenant?.shortName || room.tenant?.name || "منصة بالدور";
  const branchName = room.tenant?.branch || "الكاونتر";

  const payloadStr = JSON.stringify({
    title: `🔔 طلبك #${ordId} جاهز للاستلام الآن!`,
    body: `${storeName} (${branchName}) · يرجى التوجه للكاونتر لاستلام طلبك`,
    tag: `baldour-ready-${ordId}-${Date.now()}`,
    url: `/demo?c=1&s=${encodeURIComponent(room.sid)}&o=${encodeURIComponent(ordId)}`,
  });

  let sent = 0;
  const keepSubs: PushSub[] = [];
  await Promise.all(
    room.pushSubs.map(async (sub) => {
      try {
        const bodyBuf = encryptWebPushPayload(sub, payloadStr);
        const authHdr = makeVapidAuthHeader(sub.endpoint);
        const resp = await fetch(sub.endpoint, {
          method: "POST",
          headers: {
            Authorization: authHdr,
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            TTL: "120",
            Urgency: "high",
          },
          body: new Uint8Array(bodyBuf),
        });
        if (resp.status !== 404 && resp.status !== 410) keepSubs.push(sub);
        if (resp.ok || resp.status === 201) sent += 1;
      } catch {
        keepSubs.push(sub);
      }
    })
  );
  room.pushSubs = keepSubs;
  return sent;
}

function getOrCreateRoom(sid: string): RoomState {
  let room = rooms.get(sid);
  if (!room) {
    room = {
      sid,
      seq: 0,
      ringSeq: 0,
      paired: false,
      pairedCount: 0,
      tenant: null,
      order: null,
      events: [],
      pushSubs: [],
      updatedAt: Date.now(),
    };
    rooms.set(sid, room);
  }
  return room;
}

export async function GET(req: NextRequest) {
  const sid = (req.nextUrl.searchParams.get("s") || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);
  if (!sid) {
    return NextResponse.json({ ok: false, err: "missing_sid" }, { status: 400 });
  }
  const room = getOrCreateRoom(sid);
  return NextResponse.json(
    {
      ok: true,
      sid: room.sid,
      seq: room.seq,
      ringSeq: room.ringSeq,
      pushedCount: 0,
      vapidPublicKey: VAPID_PUBLIC_KEY,
      paired: room.paired,
      pairedCount: room.pairedCount,
      tenant: room.tenant,
      order: room.order,
      events: room.events,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  const sid = (req.nextUrl.searchParams.get("s") || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);
  if (!sid) {
    return NextResponse.json({ ok: false, err: "missing_sid" }, { status: 400 });
  }

  const room = getOrCreateRoom(sid);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const act = String(body.action || "sync");
  room.updatedAt = Date.now();
  let pushedCount = 0;

  if (act === "sync") {
    const prevStatus = room.order?.status || null;
    const prevRingCount = room.order?.ringCount || 0;
    if (body.tenant && typeof body.tenant === "object") {
      room.tenant = body.tenant as RoomState["tenant"];
    }
    if (body.order && typeof body.order === "object") {
      room.order = body.order as RoomState["order"];
    }
    room.seq += 1;

    const nextStatus = room.order?.status || null;
    const nextRingCount = room.order?.ringCount || 0;
    if ((prevStatus !== "ready" && nextStatus === "ready") || nextRingCount > prevRingCount || Boolean(body.triggerAlert)) {
      room.ringSeq += 1;
      pushedCount = await dispatchRoomWebPush(room);

      // Bridge live alert into production APNs HTTP/2 Live Activity + Audit Log
      const store = getStore();
      const ordNum = String(room.order?.id || "511");
      const matchedOrder = store.orders.find((o) => o.orderNumber === ordNum);
      if (matchedOrder) {
        const iosRegs = store.pushRegistrations.filter(
          (r) => r.orderId === matchedOrder.id && r.platform === "ios_live_activity" && r.apnsActivityToken
        );
        for (const reg of iosRegs) {
          await sendApnsLiveActivityPush({
            activityPushToken: reg.apnsActivityToken!,
            orderNumber: ordNum,
            restaurantNameAr: room.tenant?.shortName || "BALDOUR",
            status: "ready",
            ringCount: nextRingCount || 1,
            isReRing: nextRingCount > 1,
          });
        }
      }
      appendAudit({
        tenantId: matchedOrder?.tenantId || null,
        actorUserId: null,
        action: "studio.order.ready_ring",
        resourceType: "order",
        resourceId: ordNum,
        metadata: { sid, webPushSent: pushedCount, ringSeq: room.ringSeq },
      });
    }
  } else if (act === "push_sub") {
    const sub = body.subscription as PushSub | undefined;
    if (sub?.endpoint && sub.keys?.p256dh && sub.keys?.auth) {
      if (!room.pushSubs.some((x) => x.endpoint === sub.endpoint)) {
        room.pushSubs.push(sub);
        if (room.pushSubs.length > 10) room.pushSubs = room.pushSubs.slice(-10);
      }
    }
  } else if (act === "pair") {
    room.paired = true;
    room.pairedCount += 1;
    if (room.order && room.order.status === "received") room.order.status = "prep";
    room.events.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "paired",
      ua: String(body.ua || "Mobile").slice(0, 40),
      orderId: String(body.orderId || room.order?.id || "511"),
      ts: Date.now(),
    });
    if (room.events.length > 20) room.events = room.events.slice(-20);
    room.seq += 1;
  } else if (act === "customer_event") {
    if ((body.evType === "cancel" || body.evType === "picked") && room.order) {
      room.order.status = "done";
    }
    room.events.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: String(body.evType || "ping"),
      orderId: String(body.orderId || room.order?.id || "511"),
      vote: body.vote || null,
      text: body.text ? String(body.text).slice(0, 240) : "",
      ts: Date.now(),
    });
    if (room.events.length > 20) room.events = room.events.slice(-20);
    room.seq += 1;
  }

  return NextResponse.json(
    {
      ok: true,
      sid: room.sid,
      seq: room.seq,
      ringSeq: room.ringSeq,
      pushedCount,
      vapidPublicKey: VAPID_PUBLIC_KEY,
      paired: room.paired,
      pairedCount: room.pairedCount,
      tenant: room.tenant,
      order: room.order,
      events: room.events,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
