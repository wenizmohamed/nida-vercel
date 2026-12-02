"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  ReceiptText,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Volume2,
} from "lucide-react";
import type { OrderStatus } from "@/lib/types";

interface PublicOrderData {
  order: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    ringCount: number;
    lastRingAt: string | null;
    readyAt: string | null;
    pickedUpAt: string | null;
    createdAt: string;
    qrExpiresAt: string;
    source: "manual" | "foodics" | "pos";
    receiptUrl: string | null;
  };
  restaurant: {
    nameAr: string;
    nameEn: string;
    logoUrl: string;
    accentColor: string;
    googleReviewUrl: string;
    chimePreset: "warm_bell" | "modern_pulse" | "gentle_chime";
  };
  branch: {
    nameAr: string;
    nameEn: string;
    city: string;
  };
  hasReview: boolean;
  vapidPublicKey: string;
}

const STEPS: { key: OrderStatus; labelAr: string; labelEn: string }[] = [
  { key: "received", labelAr: "تم الاستلام", labelEn: "Received" },
  { key: "preparing", labelAr: "قيد التجهيز", labelEn: "Preparing" },
  { key: "ready", labelAr: "جاهز الآن", labelEn: "Ready" },
  { key: "picked_up", labelAr: "مكتمل", labelEn: "Picked Up" },
];

const LED_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function getContrastText(hex: string): string {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return "#FFFFFF";
  const channels = [0, 2, 4].map((offset) => parseInt(clean.slice(offset, offset + 2), 16) / 255);
  const [r, g, b] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4)
  );
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.42 ? "#111827" : "#FFFFFF";
}

function buildSilentWavUrl(): string {
  const sampleRate = 8000;
  const numSamples = sampleRate * 2;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

export function CustomerPagerClient({
  token,
  isAppClipRoute = false,
}: {
  token: string;
  isAppClipRoute?: boolean;
}) {
  const [data, setData] = useState<PublicOrderData | null>(null);
  const [error, setError] = useState<string>("");
  const [alertArmed, setAlertArmed] = useState<boolean>(false);
  const [webPushActive, setWebPushActive] = useState<boolean>(false);
  const [isRinging, setIsRinging] = useState<boolean>(false);

  const [reviewChoice, setReviewChoice] = useState<"positive" | "negative" | null>(null);
  const [reviewComment, setReviewComment] = useState<string>(
    "القهوة لذيذة والخدمة سريعة وممتازة!"
  );
  const [reviewSubmitted, setReviewSubmitted] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const keepAliveAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastRingRef = useRef<number>(0);

  const playChime = useCallback((preset: string = "warm_bell") => {
    setIsRinging(true);
    setTimeout(() => setIsRinging(false), 4000);
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([260, 110, 260, 110, 480]);
      }
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current && AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});

      const freqs =
        preset === "modern_pulse"
          ? [660, 880, 1100, 1320]
          : preset === "gentle_chime"
          ? [523.25, 659.25, 783.99]
          : [587.33, 880, 1174.66, 880];

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.16);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.35, ctx.currentTime + idx * 0.16 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.16);
        osc.stop(ctx.currentTime + idx * 0.16 + 0.6);
      });
    } catch {
      // ignore autoplay restriction prior to gesture
    }
  }, []);

  const updateMediaSession = useCallback((d: PublicOrderData) => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    const label = STEPS.find((s) => s.key === d.order.status)?.labelAr || d.order.status;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `طلب #${d.order.orderNumber} · ${label}`,
        artist: d.restaurant.nameAr,
        album: "BALDOUR Live Order Pager",
      });
    } catch {
      // ignore
    }
  }, []);

  const fetchOrder = useCallback(async () => {
    try {
      const r = await fetch(`/api/orders/public/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      const json = await r.json();
      if (!r.ok) {
        setError(json.error || "رمز الطلب غير صالح أو منتهي الصلاحية");
        return;
      }
      setData((prev) => {
        const nextRing = json.order.ringCount || 0;
        const becameReady = prev && prev.order.status !== "ready" && json.order.status === "ready";
        const ringIncremented = prev && nextRing > lastRingRef.current;
        if (becameReady || ringIncremented) {
          playChime(json.restaurant.chimePreset);
        }
        lastRingRef.current = nextRing;
        updateMediaSession(json);
        return json;
      });
      if (json.hasReview) setReviewSubmitted(true);
    } catch {
      setError("تعذر الاتصال بالخادم، جاري إعادة المحاولة...");
    }
  }, [token, playChime, updateMediaSession]);

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 3500);
    const es = new EventSource(`/api/realtime/stream?orderToken=${encodeURIComponent(token)}`);
    es.addEventListener("order", () => {
      fetchOrder();
    });
    return () => {
      clearInterval(interval);
      es.close();
    };
  }, [token, fetchOrder]);

  async function armAlertsAndPush() {
    setAlertArmed(true);
    try {
      if (!keepAliveAudioRef.current) {
        const audio = new Audio(buildSilentWavUrl());
        audio.loop = true;
        audio.volume = 0.01;
        keepAliveAudioRef.current = audio;
      }
      await keepAliveAudioRef.current.play().catch(() => {});
      playChime(data?.restaurant.chimePreset || "warm_bell");
      if (data) updateMediaSession(data);
    } catch {
      // ignore
    }

    try {
      if ("serviceWorker" in navigator && "Notification" in window) {
        const perm = await Notification.requestPermission();
        if (perm === "granted") {
          const reg = await navigator.serviceWorker.register("/sw.js");
          if (data?.vapidPublicKey && "pushManager" in reg) {
            const sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(data.vapidPublicKey) as BufferSource,
            });
            const subJson = sub.toJSON();
            if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
              await fetch("/api/devices/webpush-subscribe", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  qrToken: token,
                  subscription: {
                    endpoint: subJson.endpoint,
                    keys: { p256dh: subJson.keys.p256dh, auth: subJson.keys.auth },
                  },
                }),
              });
              setWebPushActive(true);
            }
          }
        }
      }
    } catch {
      // graceful fallback
    }
  }

  async function submitReview(sentiment: "positive" | "negative") {
    const commentToSend =
      sentiment === "positive"
        ? reviewComment.trim() || "القهوة لذيذة والخدمة ممتازة!"
        : reviewComment.trim() || "ملاحظة خاصة لإدارة المطعم";

    const r = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        qrToken: token,
        sentiment,
        comment: commentToSend,
      }),
    });
    const res = await r.json();
    setReviewSubmitted(true);

    if (sentiment === "positive" && res.googleReviewUrl) {
      try {
        await navigator.clipboard.writeText(commentToSend);
        setCopiedNotice(true);
      } catch {
        // ignore
      }
      window.open(res.googleReviewUrl, "_blank", "noopener,noreferrer");
    }
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4F0] p-6">
        <div className="max-w-sm rounded-3xl border border-[#E5E3DC] bg-white p-8 text-center shadow-xl">
          <Clock className="mx-auto mb-3 h-10 w-10 text-[#E11D48]" />
          <h1 className="text-lg font-extrabold text-[#111827]">{error}</h1>
          <p className="mt-2 text-xs text-[#6B7280]">
            تنتهي صلاحية رمز الـ QR تلقائياً بعد إتمام الطلب حفاظاً على الخصوصية والأمان.
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4F0]">
        <div className="rounded-full border border-[#E5E3DC] bg-white px-5 py-2.5 text-sm font-bold text-[#111827] shadow-sm animate-pulse">
          جاري مزامنة البيجر الرقمي...
        </div>
      </div>
    );
  }

  const { order, restaurant, branch } = data;
  const tenantAccent = restaurant.accentColor || "#0F766E";
  const tenantAccentText = getContrastText(tenantAccent);
  const activeStepIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === order.status)
  );
  const isReady = order.status === "ready";
  const isPickedUp = order.status === "picked_up";
  const ledColor = isReady ? "#10B981" : isPickedUp ? "#3B82F6" : "#F59E0B";
  const ledGlow = isReady
    ? "0 0 14px #10B981, 0 0 28px rgba(16,185,129,0.65)"
    : isPickedUp
    ? "0 0 10px #3B82F6"
    : "0 0 12px #F59E0B, 0 0 22px rgba(245,158,11,0.55)";

  return (
    <div
      className={`min-h-screen transition-colors duration-500 ${
        isReady ? "bg-[#06281E] text-white" : "bg-[#F5F4F0] text-[#111827]"
      }`}
    >
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-4 py-5">
        <div>
          {/* Dynamic Island Live Activity Pill */}
          <div className="mx-auto mb-5 flex w-fit items-center gap-3 rounded-full bg-[#090D16] px-4 py-2 text-xs font-bold text-white shadow-xl ring-1 ring-white/10">
            <span
              className="h-2.5 w-2.5 rounded-full animate-pulse"
              style={{ backgroundColor: ledColor, boxShadow: ledGlow }}
            />
            <span className="ltr font-mono text-sm font-extrabold tracking-tight">
              #{order.orderNumber}
            </span>
            <span className="text-white/40">|</span>
            <span className="text-[11px] text-white/90">
              {isReady
                ? "طلبك جاهز الآن!"
                : isPickedUp
                ? "تم الاستلام"
                : isAppClipRoute
                ? "App Clip · Live Activity"
                : "بيجر بالدور المباشر"}
            </span>
            <Sparkles className="h-3.5 w-3.5" style={{ color: tenantAccent }} />
          </div>

          {/* Restaurant Brand Header */}
          <div
            className={`flex items-center justify-between rounded-2xl border p-3.5 shadow-sm ${
              isReady
                ? "border-emerald-400/30 bg-white/10"
                : "border-[#E5E3DC] bg-white"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                style={{ backgroundColor: restaurant.accentColor || "#E11D48" }}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-base font-extrabold text-white shadow-sm"
              >
                {restaurant.logoUrl ? (
                  <img
                    src={restaurant.logoUrl}
                    alt={restaurant.nameAr}
                    className="h-full w-full rounded-xl object-cover"
                  />
                ) : (
                  restaurant.nameAr.slice(0, 1)
                )}
              </div>
              <div>
                <h1 className="text-sm font-extrabold">{restaurant.nameAr}</h1>
                <p className={`text-[11px] ${isReady ? "text-emerald-200" : "text-[#6B7280]"}`}>
                  {branch.nameAr}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
                alertArmed
                  ? "bg-emerald-500/20 text-emerald-500"
                  : isReady
                  ? "bg-emerald-400 text-[#06281E]"
                  : "bg-[#FFF1F2] text-[#E11D48]"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
              {alertArmed ? "التنبيه مفعّل" : "متصل لحظياً"}
            </span>
          </div>

          {/* Crimson Unmute & Lock-Screen Alert Banner */}
          {!isPickedUp && !alertArmed && (
            <button
              onClick={armAlertsAndPush}
              className="mt-4 flex min-h-16 w-full items-center justify-between rounded-2xl px-4 py-3.5 text-right shadow-lg transition hover:opacity-90 active:scale-[0.98]"
              style={{ backgroundColor: tenantAccent, color: tenantAccentText }}
            >
              <div className="flex items-center gap-3">
                <Volume2 className="h-6 w-6 shrink-0 animate-bounce" />
                <div>
                  <div className="text-xs font-extrabold">
                    من فضلك شيل الصامت · فعّل تنبيه الجاهزية
                  </div>
                  <div className="text-[10.5px]" style={{ color: tenantAccentText, opacity: 0.82 }}>
                    اضغط لتفعيل الصوت والاهتزاز وإشعارات Web Push عند توفرها
                  </div>
                </div>
              </div>
              <span
                className="shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold"
                style={{ backgroundColor: tenantAccentText, color: tenantAccent }}
              >
                تفعيل
              </span>
            </button>
          )}

          {/* Physical 8-LED Digital Buzzer Puck Card (Signature v5.2 Visual) */}
          <div
            className={`mt-4 rounded-3xl border p-6 text-center shadow-lg transition-all ${
              isReady
                ? "border-emerald-400/60 bg-[#0B3A2C]"
                : "border-[#E5E3DC] bg-white"
            } ${isRinging ? "scale-[1.02]" : ""}`}
          >
            {/* Glowing Black Squircle Buzzer Puck */}
            <div className="relative mx-auto flex h-52 w-52 items-center justify-center rounded-[42px] border-[3px] border-[#1F2937] bg-gradient-to-br from-[#1A202E] via-[#111827] to-[#090D16] shadow-2xl">
              {/* 8 Radial Glowing LEDs */}
              {LED_ANGLES.map((deg) => (
                <span
                  key={deg}
                  className={isReady ? "animate-ping" : "animate-pulse"}
                  style={{
                    position: "absolute",
                    width: "9px",
                    height: "9px",
                    borderRadius: "999px",
                    backgroundColor: ledColor,
                    boxShadow: ledGlow,
                    transform: `rotate(${deg}deg) translate(82px)`,
                  }}
                />
              ))}

              {/* Inner Brushed Metallic Ring */}
              <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-white/10 bg-[#0B0F18]/90 shadow-inner">
                <span className="text-[10px] font-bold tracking-widest text-white/50">
                  BALDOUR PAGER
                </span>
                <span className="ltr font-mono text-5xl font-extrabold tracking-tight text-white">
                  #{order.orderNumber}
                </span>
                <span
                  className="mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
                  style={{
                    backgroundColor: isReady
                      ? "rgba(16,185,129,0.2)"
                      : "rgba(245,158,11,0.18)",
                    color: ledColor,
                  }}
                >
                  {isReady
                    ? "جاهز للاستلام!"
                    : isPickedUp
                    ? "تم الاستلام"
                    : "بانتظار النداء"}
                </span>
              </div>
            </div>

            {/* Status Pill */}
            <div className="mt-5 flex items-center justify-center">
              {isReady ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-4 py-1.5 text-xs font-extrabold text-[#06281E] animate-pulse">
                  <BellRing className="h-4 w-4" />
                  طلبك جاهز عند الكاونتر الآن!
                </span>
              ) : isPickedUp ? (
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-extrabold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  تم تسليم الطلب - بالعافية!
                </span>
              ) : (
                <span
                  className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-extrabold"
                  style={{ backgroundColor: `${tenantAccent}18`, color: tenantAccent }}
                >
                  جاري تحضير طلبك بعناية في المطبخ
                </span>
              )}
            </div>

            {/* 4-Stage Progress Bar */}
            <div className="mt-6 grid grid-cols-4 gap-2">
              {STEPS.map((step, i) => {
                const done = i <= activeStepIdx;
                return (
                  <div key={step.key} className="space-y-1.5">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        done
                          ? isReady
                            ? "bg-emerald-400"
                            : "bg-[#E11D48]"
                          : isReady
                          ? "bg-white/15"
                          : "bg-[#E5E3DC]"
                      }`}
                      style={done && !isReady ? { backgroundColor: tenantAccent } : undefined}
                    />
                    <div
                      className={`text-[10px] font-bold ${
                        done
                          ? isReady
                            ? "text-emerald-200"
                            : "text-[#111827]"
                          : isReady
                          ? "text-white/40"
                          : "text-[#9CA3AF]"
                      }`}
                    >
                      {step.labelAr}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {order.receiptUrl && (
            <a
              href={order.receiptUrl}
              target={order.receiptUrl.startsWith("/") ? undefined : "_blank"}
              rel="noopener noreferrer"
              className={`mt-4 flex min-h-14 items-center justify-between rounded-2xl border px-4 py-3 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                isReady
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-[#E5E3DC] bg-white text-[#111827] shadow-sm"
              }`}
            >
              <span className="flex items-center gap-3">
                <ReceiptText className="h-5 w-5 shrink-0" style={{ color: isReady ? "#6EE7B7" : restaurant.accentColor }} />
                <span>
                  <span className="block text-sm font-extrabold">عرض الفاتورة الإلكترونية</span>
                  <span className={`mt-0.5 block text-[11px] ${isReady ? "text-emerald-100" : "text-[#57534E]"}`}>
                    {order.receiptUrl.startsWith("/receipt/demo-") ? "فاتورة تجريبية لتوضيح رابط POS" : "صادرة من نظام نقاط البيع مباشرة"}
                  </span>
                </span>
              </span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          )}

          {/* Post-Pickup Smart Google Maps Review Filter */}
          {(isPickedUp || isReady) && !reviewSubmitted && (
            <div
              className={`mt-4 rounded-3xl border p-5 ${
                isReady
                  ? "border-white/15 bg-white/10 text-white"
                  : "border-[#E5E3DC] bg-white text-[#111827] shadow-sm"
              }`}
            >
              <div className="text-center text-sm font-extrabold">
                كيف كانت تجربتك مع {restaurant.nameAr}؟
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setReviewChoice("positive");
                    setReviewComment("القهوة لذيذة والخدمة سريعة وممتازة!");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition ${
                    reviewChoice === "positive"
                      ? "border-emerald-500 bg-emerald-600 text-white"
                      : isReady
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-[#E5E3DC] bg-[#F9F8F5] text-[#111827] hover:border-emerald-500"
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  ممتازة جداً
                </button>
                <button
                  onClick={() => {
                    setReviewChoice("negative");
                    setReviewComment("");
                  }}
                  className={`flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition ${
                    reviewChoice === "negative"
                      ? "border-[#E11D48] bg-[#E11D48] text-white"
                      : isReady
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-[#E5E3DC] bg-[#F9F8F5] text-[#111827] hover:border-[#E11D48]"
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" />
                  تحتاج تحسين
                </button>
              </div>

              {reviewChoice && (
                <div className="mt-3 space-y-2.5">
                  <textarea
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={
                      reviewChoice === "positive"
                        ? "اكتب كلمة حلوة (سيتم نسخها وفتح خرائط جوجل مباشرة)..."
                        : "شاركنا ملاحظتك بسرية تامة لتصل لمدير الفرع فوراً..."
                    }
                    className="w-full rounded-xl border border-[#D4D2CA] bg-white p-3 text-xs text-[#111827] outline-none"
                  />
                  <button
                    onClick={() => submitReview(reviewChoice)}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition-opacity hover:opacity-90"
                    style={{ backgroundColor: tenantAccent, color: tenantAccentText }}
                  >
                    {reviewChoice === "positive" ? (
                      <>
                        <ExternalLink className="h-3.5 w-3.5" />
                        نسخ التقييم وفتح خرائط جوجل
                      </>
                    ) : (
                      <>
                        <MessageSquare className="h-3.5 w-3.5" />
                        إرسال الملاحظة لمدير المطعم
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {reviewSubmitted && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-xs font-bold text-emerald-800">
              شكراً لمشاركتك تقييمك!{" "}
              {copiedNotice
                ? "تم نسخ النص لخرائط جوجل بنجاح."
                : "وصلت ملاحظتك لإدارة المطعم بسرية تامة."}
            </div>
          )}
        </div>

        <footer className="mt-7 text-center text-[11px] opacity-75">
          <div>
            مدعوم بمنصة <span className="ltr font-mono font-bold">BALDOUR Cloud</span> · بدون تحميل تطبيق
          </div>
          {alertArmed && (
            <div className="mt-1">
              {webPushActive
                ? "إشعارات Web Push + الصوت الخلفي مفعّلة"
                : "جلسة التنبيه الصوتي والاهتزاز الخلفي مفعّلة"}
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
