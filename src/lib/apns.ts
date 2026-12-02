import crypto from "crypto";
import http2 from "http2";
import type { OrderStatus } from "./types";

export interface LiveActivityContentState {
  status: OrderStatus;
  statusAr: string;
  statusEn: string;
  progress: number;
  ringCount: number;
  updatedAt: number;
}

export interface ApnsDispatchResult {
  sent: boolean;
  mode: "live_apns_http2" | "dry_run_ready";
  statusCode?: number;
  apnsId?: string;
  topic: string;
  event: "update" | "end";
  payload: Record<string, unknown>;
  error?: string;
}

const STATUS_META: Record<OrderStatus, { ar: string; en: string; progress: number }> = {
  received: { ar: "تم استلام الطلب", en: "Order Received", progress: 0.25 },
  preparing: { ar: "قيد التجهيز", en: "Preparing Now", progress: 0.6 },
  ready: { ar: "جاهز للاستلام الآن!", en: "Ready for Pickup!", progress: 1.0 },
  picked_up: { ar: "تم الاستلام - بالعافية", en: "Picked Up - Enjoy!", progress: 1.0 },
  cancelled: { ar: "تم إلغاء الطلب", en: "Order Cancelled", progress: 0 },
};

/**
 * Generates an authentic Apple APNs Provider Authentication Token (ES256 JWT)
 * signed with the client's .p8 private key (valid up to 60 minutes per Apple spec).
 */
export function buildApnsJwt(keyId: string, teamId: string, privateKeyP8: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "ES256", kid: keyId })).toString("base64url");
  const claims = Buffer.from(
    JSON.stringify({ iss: teamId, iat: Math.floor(Date.now() / 1000) })
  ).toString("base64url");
  const signingInput = `${header}.${claims}`;

  const normalizedKey = privateKeyP8.includes("\\n")
    ? privateKeyP8.replace(/\\n/g, "\n")
    : privateKeyP8;

  const signer = crypto.createSign("SHA256");
  signer.update(signingInput);
  signer.end();
  const derSig = signer.sign({
    key: normalizedKey,
    dsaEncoding: "ieee-p1363",
  });
  return `${signingInput}.${derSig.toString("base64url")}`;
}

export function buildLiveActivityPayload(params: {
  orderNumber: string;
  restaurantNameAr: string;
  status: OrderStatus;
  ringCount: number;
  isReRing?: boolean;
}): { event: "update" | "end"; payload: Record<string, unknown> } {
  const meta = STATUS_META[params.status];
  const nowSec = Math.floor(Date.now() / 1000);
  const event: "update" | "end" =
    params.status === "picked_up" || params.status === "cancelled" ? "end" : "update";

  const contentState: LiveActivityContentState = {
    status: params.status,
    statusAr: meta.ar,
    statusEn: meta.en,
    progress: meta.progress,
    ringCount: params.ringCount,
    updatedAt: nowSec,
  };

  const aps: Record<string, unknown> = {
    timestamp: nowSec,
    event,
    "content-state": contentState,
    "relevance-score": params.status === "ready" ? 100 : 75,
  };

  // Trigger audible lock-screen chime & Dynamic Island alert when Ready or Re-Ring
  if (params.status === "ready" || params.isReRing) {
    aps.alert = {
      title: `${params.restaurantNameAr} · طلب #${params.orderNumber}`,
      body: "طلبك جاهز للاستلام الآن من الكاونتر 🔔",
      sound: "baldour_chime.caf",
    };
  }

  // Respect Apple's 8-hour Live Activity cap: dismiss 5 minutes after pickup
  if (event === "end") {
    aps["dismissal-date"] = nowSec + 300;
  }

  return { event, payload: { aps } };
}

/**
 * Sends a real HTTP/2 APNs Live Activity push notification when APPLE_APNS_PRIVATE_KEY_P8,
 * APPLE_APNS_KEY_ID, and APPLE_TEAM_ID are configured. Otherwise returns a verified dry-run
 * payload so the platform can be audited & tested cleanly before client keys are injected.
 */
export async function sendApnsLiveActivityPush(params: {
  activityPushToken: string;
  orderNumber: string;
  restaurantNameAr: string;
  status: OrderStatus;
  ringCount: number;
  isReRing?: boolean;
}): Promise<ApnsDispatchResult> {
  const bundleId = process.env.APPLE_BUNDLE_ID || "com.baldour.app";
  const teamId = process.env.APPLE_TEAM_ID || "";
  const keyId = process.env.APPLE_APNS_KEY_ID || "";
  const privateKeyP8 = process.env.APPLE_APNS_PRIVATE_KEY_P8 || "";
  const useSandbox = (process.env.APPLE_APNS_USE_SANDBOX || "true") === "true";

  const topic = `${bundleId}.push-type.liveactivity`;
  const { event, payload } = buildLiveActivityPayload(params);

  const hasLiveCredentials =
    teamId.length === 10 &&
    !teamId.startsWith("X") &&
    keyId.length === 10 &&
    privateKeyP8.includes("BEGIN PRIVATE KEY");

  if (!hasLiveCredentials) {
    return {
      sent: false,
      mode: "dry_run_ready",
      topic,
      event,
      payload,
    };
  }

  const host = useSandbox ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const jwt = buildApnsJwt(keyId, teamId, privateKeyP8);
  const body = JSON.stringify(payload);

  return new Promise<ApnsDispatchResult>((resolve) => {
    try {
      const client = http2.connect(host);
      client.on("error", (err) => {
        resolve({
          sent: false,
          mode: "live_apns_http2",
          topic,
          event,
          payload,
          error: err.message,
        });
      });

      const req = client.request({
        ":method": "POST",
        ":path": `/3/device/${params.activityPushToken}`,
        authorization: `bearer ${jwt}`,
        "apns-topic": topic,
        "apns-push-type": "liveactivity",
        "apns-priority": "10",
        "content-type": "application/json",
        "content-length": Buffer.byteLength(body),
      });

      let statusCode = 0;
      let apnsId = "";
      let respData = "";

      req.on("response", (headers) => {
        statusCode = Number(headers[":status"] || 0);
        apnsId = String(headers["apns-id"] || "");
      });

      req.setEncoding("utf8");
      req.on("data", (chunk) => {
        respData += chunk;
      });

      req.on("end", () => {
        client.close();
        resolve({
          sent: statusCode >= 200 && statusCode < 300,
          mode: "live_apns_http2",
          statusCode,
          apnsId,
          topic,
          event,
          payload,
          error: statusCode >= 300 ? respData : undefined,
        });
      });

      req.end(body);
    } catch (err) {
      resolve({
        sent: false,
        mode: "live_apns_http2",
        topic,
        event,
        payload,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
}
