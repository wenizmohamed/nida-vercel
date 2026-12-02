"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { BellRing, ExternalLink, Printer, Smartphone, Sparkles } from "lucide-react";
import { QrCanvas } from "@/components/QrCanvas";
import type { Order } from "@/lib/types";

interface CounterPayload {
  branch: { id: string; slug: string; nameAr: string; nameEn: string; city: string };
  restaurant: { nameAr: string; nameEn: string; logoUrl: string; accentColor: string };
  latestOrder: Order | null;
  activeOrders: Order[];
}

export default function CounterDisplayPage() {
  const params = useParams<{ branchSlug: string }>();
  const branchSlug = params.branchSlug;
  const [data, setData] = useState<CounterPayload | null>(null);
  const [origin, setOrigin] = useState<string>("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const loadCounter = useCallback(async () => {
    const r = await fetch(`/api/counter/${encodeURIComponent(branchSlug)}`, { cache: "no-store" });
    if (r.ok) {
      setData(await r.json());
    }
  }, [branchSlug]);

  useEffect(() => {
    loadCounter();
    const timer = setInterval(loadCounter, 3500);
    const es = new EventSource(`/api/realtime/stream?branchSlug=${encodeURIComponent(branchSlug)}`);
    es.addEventListener("order", () => loadCounter());
    return () => {
      clearInterval(timer);
      es.close();
    };
  }, [branchSlug, loadCounter]);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4F0] text-[#111827] font-bold">
        جاري تشغيل شاشة الكاونتر الذكية...
      </div>
    );
  }

  const latest = data.latestOrder;
  const readyOrders = data.activeOrders.filter((o) => o.status === "ready");
  const preparingOrders = data.activeOrders.filter(
    (o) => o.status === "received" || o.status === "preparing"
  );

  const iphoneUrl = latest ? `${origin}/clip/o/${latest.qrToken}` : "";
  const androidUrl = latest ? `${origin}/o/${latest.qrToken}` : "";

  return (
    <div className="min-h-screen bg-[#F5F4F0] text-[#111827] p-5 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Studio Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E3DC] bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl text-xl font-extrabold text-white shadow-md"
              style={{ backgroundColor: data.restaurant.accentColor || "#0F766E" }}
            >
              {data.restaurant.logoUrl ? (
                <img src={data.restaurant.logoUrl} alt={`شعار ${data.restaurant.nameAr}`} className="h-full w-full object-cover" />
              ) : (
                data.restaurant.nameAr.slice(0, 1)
              )}
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#111827]">{data.restaurant.nameAr}</h1>
              <p className="text-xs font-medium text-[#6B7280]">
                {data.branch.nameAr} · شاشة تابلت الكاونتر الذكية (Dual QR)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {latest && (
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-4 py-2 text-xs font-bold text-[#111827] hover:border-[#E11D48]"
              >
                <Printer className="h-4 w-4 text-[#E11D48]" />
                طباعة إيصال QR (80mm)
              </button>
            )}
            <Link
              href="/demo"
              className="rounded-xl bg-[#111827] px-4 py-2 text-xs font-bold text-white hover:bg-[#1F2937]"
            >
              العودة لمختبر بالدور
            </Link>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Dual QR Scan Stage */}
          <div className="lg:col-span-7 rounded-3xl border border-[#E5E3DC] bg-white p-7 shadow-sm">
            {latest ? (
              <div className="space-y-6 text-center">
                <div>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#FFF1F2] px-4 py-1 text-xs font-bold text-[#E11D48]">
                    <Sparkles className="h-3.5 w-3.5" />
                    امسح الرمز بكاميرا جوالك لتفعيل البيجر الرقمي بدون تحميل تطبيق
                  </span>
                  <div className="mt-3 text-xs font-bold text-[#6B7280]">
                    رقم الطلب / الفاتورة الحالي
                  </div>
                  <div
                    className="mx-auto mt-2 inline-flex items-center justify-center rounded-2xl border-2 px-6 py-2"
                    style={{ borderColor: data.restaurant.accentColor, backgroundColor: `${data.restaurant.accentColor}12` }}
                  >
                    <span className="ltr font-mono text-5xl font-extrabold tracking-tight" style={{ color: data.restaurant.accentColor }}>
                      #{latest.orderNumber}
                    </span>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {/* iPhone App Clip QR */}
                  <div className="flex flex-col items-center rounded-2xl border border-[#E5E3DC] bg-[#F9F8F5] p-5">
                    <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                      <Smartphone className="h-4 w-4 text-[#E11D48]" />
                      آيفون (iPhone App Clip)
                    </div>
                    <div className="rounded-2xl border border-[#E5E3DC] bg-white p-2.5 shadow-sm">
                      <QrCanvas value={iphoneUrl} size={184} />
                    </div>
                    <p className="mt-3 text-[11px] text-[#6B7280]">
                      يفتح بطاقة شاشة القفل و Dynamic Island فوراً
                    </p>
                    <a
                      href={iphoneUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48] hover:underline"
                    >
                      فتح معاينة الرابط <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {/* Android / Web Push QR */}
                  <div className="flex flex-col items-center rounded-2xl border border-[#E5E3DC] bg-[#F9F8F5] p-5">
                    <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-[#111827]">
                      <Smartphone className="h-4 w-4 text-emerald-600" />
                      أندرويد / المتصفح المباشر
                    </div>
                    <div className="rounded-2xl border border-[#E5E3DC] bg-white p-2.5 shadow-sm">
                      <QrCanvas value={androidUrl} size={184} />
                    </div>
                    <p className="mt-3 text-[11px] text-[#6B7280]">
                      متابعة فورية مع رنين خلفي وإشعارات Web Push
                    </p>
                    <a
                      href={androidUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                    >
                      فتح معاينة الرابط <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Printable 80mm Thermal Receipt */}
                <div className="thermal-receipt hidden print:block text-center text-black">
                  <div className="text-lg font-bold">{data.restaurant.nameAr}</div>
                  <div className="text-xs">{data.branch.nameAr}</div>
                  <div className="my-2 border-y border-dashed border-black py-2 text-3xl font-extrabold">
                    #{latest.orderNumber}
                  </div>
                  <div className="my-2 flex justify-center">
                    <QrCanvas value={iphoneUrl} size={160} />
                  </div>
                  <div className="text-xs font-bold">امسح الرمز لتنبيه جاهزية طلبك</div>
                  <div className="mt-1 text-[10px]">Powered by BALDOUR</div>
                </div>
              </div>
            ) : (
              <div className="py-20 text-center text-sm font-bold text-[#6B7280]">
                لا توجد طلبات نشطة حالياً · بانتظار أول طلب من الكاشير أو Foodics
              </div>
            )}
          </div>

          {/* Live Pickup Callout Board */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="flex-1 rounded-3xl border border-emerald-500/30 bg-[#06281E] p-6 text-white shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-emerald-300">
                  <BellRing className="h-5 w-5 animate-bounce" />
                  جاهز للاستلام الآن
                </h2>
                <span className="ltr rounded-full bg-emerald-400/20 px-3 py-0.5 font-mono text-xs font-bold text-emerald-300">
                  {readyOrders.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {readyOrders.length === 0 ? (
                  <div className="col-span-2 py-8 text-center text-xs text-emerald-200/70">
                    لا توجد طلبات بانتظار الاستلام حالياً
                  </div>
                ) : (
                  readyOrders.map((o) => (
                    <div
                      key={o.id}
                      className="ltr rounded-2xl bg-emerald-400 py-4 text-center font-mono text-3xl font-extrabold text-[#06281E] shadow-lg"
                    >
                      #{o.orderNumber}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex-1 rounded-3xl border border-[#E5E3DC] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#111827]">قيد التجهيز</h2>
                <span className="ltr rounded-full bg-[#FFF1F2] px-3 py-0.5 font-mono text-xs font-bold text-[#E11D48]">
                  {preparingOrders.length}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {preparingOrders.map((o) => (
                  <div
                    key={o.id}
                    className="ltr rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] py-3 text-center font-mono text-xl font-extrabold text-[#111827]"
                  >
                    #{o.orderNumber}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
