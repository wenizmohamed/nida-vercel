import webpush from "web-push";
import type { OrderStatus } from "./types";

let vapidInitialized = false;

function ensureVapid(): boolean {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
  const priv = process.env.VAPID_PRIVATE_KEY || "";
  const subj = process.env.VAPID_SUBJECT || "mailto:ops@baldour.app";
  if (!pub || !priv) return false;
  if (!vapidInitialized) {
    webpush.setVapidDetails(subj, pub, priv);
    vapidInitialized = true;
  }
  return true;
}

export async function sendWebPushNotification(params: {
  endpoint: string;
  p256dh: string;
  auth: string;
  orderNumber: string;
  restaurantNameAr: string;
  status: OrderStatus;
  url: string;
}): Promise<{ sent: boolean; mode: "live_vapid" | "dry_run_ready"; error?: string }> {
  const payload = JSON.stringify({
    title: `${params.restaurantNameAr} · طلب #${params.orderNumber}`,
    body:
      params.status === "ready"
        ? "طلبك جاهز للاستلام الآن من الكاونتر!"
        : params.status === "preparing"
        ? "جاري تجهيز طلبك الآن"
        : params.status === "picked_up"
        ? "تم تسليم طلبك بالعافية"
        : "تم تحديث حالة طلبك",
    orderNumber: params.orderNumber,
    status: params.status,
    url: params.url,
    vibrate: [250, 100, 250, 100, 400],
  });

  if (!ensureVapid()) {
    return { sent: false, mode: "dry_run_ready" };
  }

  try {
    await webpush.sendNotification(
      {
        endpoint: params.endpoint,
        keys: { p256dh: params.p256dh, auth: params.auth },
      },
      payload
    );
    return { sent: true, mode: "live_vapid" };
  } catch (err) {
    return {
      sent: false,
      mode: "live_vapid",
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
