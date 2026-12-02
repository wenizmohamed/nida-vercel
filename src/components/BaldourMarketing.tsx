"use client";

import { useEffect, useState, type CSSProperties, type PointerEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BellRing,
  Check,
  ChevronDown,
  Link2,
  Menu,
  Phone,
  QrCode,
  ReceiptText,
  Store,
  X,
} from "lucide-react";
import type { Plan } from "@/lib/types";

type DemoStatus = "received" | "preparing" | "ready" | "picked_up";

const DEMO_STEPS: { key: DemoStatus; label: string; title: string; detail: string }[] = [
  { key: "received", label: "استلام", title: "وصل الطلب", detail: "الكاشير أنشأ الطلب من نقطة البيع." },
  { key: "preparing", label: "تجهيز", title: "قيد التجهيز", detail: "العميل يرى التقدم من جواله." },
  { key: "ready", label: "جاهز", title: "جاهز الآن", detail: "يصل التنبيه ويظهر زر الفاتورة." },
  { key: "picked_up", label: "تسليم", title: "تم الاستلام", detail: "تُغلق المتابعة وتُفتح التقييمات." },
];

function formatKwd(value: number) {
  return new Intl.NumberFormat("ar-KW", { maximumFractionDigits: 3 }).format(value);
}

export function BaldourSymbol() {
  return (
    <span className="baldour-symbol" aria-hidden="true">
      <span className="baldour-symbol-dots">
        <span className="baldour-symbol-dot" />
        <span className="baldour-symbol-dot" />
        <span className="baldour-symbol-dot" />
      </span>
      <span className="baldour-symbol-line" />
    </span>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="leading-none">
        <span className="block font-display text-[22px] font-bold tracking-[-0.04em] text-[var(--brand-ink)]">بالدور</span>
        {!compact && (
          <span className="mt-1 block text-[10px] font-semibold tracking-[0.22em] text-[var(--brand-muted)]" dir="ltr">
            BALDOUR
          </span>
        )}
      </span>
      <BaldourSymbol />
    </span>
  );
}

function revealStyle(order: number): CSSProperties {
  return { animationDelay: `${order * 80}ms` };
}

export function BaldourMarketing({ plans }: { plans: Plan[] }) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [demoIndex, setDemoIndex] = useState(1);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const demo = DEMO_STEPS[demoIndex];
  const showReceipt = demo.key === "ready" || demo.key === "picked_up";

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((event.clientY - rect.top) / rect.height - 0.5) * 2,
    });
  }

  const planIcons = [Store, BellRing, Link2];
  const flow = [
    {
      icon: Store,
      title: "الطلب يبدأ من الكاشير",
      text: "Foodics أو أي POS يرسل رقم الطلب والحالة والفاتورة الإلكترونية إن وُجدت.",
    },
    {
      icon: QrCode,
      title: "العميل يمسح الرمز",
      text: "لا تحميل ولا حساب. تفتح صفحة الطلب بهوية المطعم مباشرة.",
    },
    {
      icon: BellRing,
      title: "الجاهزية تصل فوراً",
      text: "يرن الجوال وتتحدث الحالة على الشاشة، ثم تبقى الفاتورة متاحة من رابط الـPOS.",
    },
  ];

  return (
    <main className="natural-page min-h-dvh overflow-x-clip bg-[var(--brand-bg)] text-[var(--brand-ink)]">
      <div className="grain-layer" aria-hidden="true" />

      <header className="natural-header sticky top-0 z-30 border-b border-[var(--brand-line)] bg-[var(--brand-bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-5 px-5 sm:px-8">
          <Link
            href="/"
            aria-label="بالدور — الصفحة الرئيسية"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-primary)]"
          >
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-[var(--brand-ink-soft)] md:flex" aria-label="التنقل الرئيسي">
            <a className="natural-nav-link" href="#flow">كيف يعمل</a>
            <a className="natural-nav-link" href="#identity">الهوية</a>
            <a className="natural-nav-link" href="#pricing">الأسعار</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="natural-nav-link hidden min-h-11 items-center px-2 text-sm font-semibold sm:inline-flex"
            >
              دخول المنصة
            </Link>
            <Link
              href="/demo"
              className="natural-button inline-flex min-h-11 items-center gap-2 px-4 text-sm font-bold"
            >
              شغّل العرض <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="natural-icon-button md:hidden"
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="absolute inset-x-4 top-[calc(100%+8px)] z-40 rounded-lg border border-[var(--brand-line)] bg-[var(--brand-surface)] p-2 shadow-[0_20px_50px_rgb(0_0_0/0.35)] md:hidden">
            {[
              ["كيف يعمل", "#flow"],
              ["الهوية", "#identity"],
              ["الأسعار", "#pricing"],
              ["دخول المنصة", "/dashboard"],
            ].map(([label, href]) => (
              href.startsWith("/") ? (
                <Link key={href} href={href} onClick={() => setMenuOpen(false)} className="mobile-menu-link">
                  {label}
                </Link>
              ) : (
                <a key={href} href={href} onClick={() => setMenuOpen(false)} className="mobile-menu-link">
                  {label}
                </a>
              )
            ))}
          </div>
        )}
      </header>

      <section className="relative mx-auto grid max-w-6xl gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[0.98fr_1.02fr] lg:items-center lg:gap-10 lg:py-24" id="flow">
        <div className="relative z-10 max-w-[590px] justify-self-end lg:justify-self-auto">
          <p className="natural-eyebrow natural-reveal" style={revealStyle(0)}>للمطاعم والمقاهي</p>
          <h1 className="natural-reveal mt-5 font-display text-[clamp(2.55rem,6.5vw,5.25rem)] font-bold leading-[1.18] tracking-[-0.045em]" style={revealStyle(1)}>
            الطلب جاهز.<br />العميل يعرف فوراً.
          </h1>
          <p className="natural-reveal mt-6 max-w-[58ch] text-base leading-8 text-[var(--brand-ink-soft)] sm:text-lg" style={revealStyle(2)}>
            بالدور يحوّل رقم الطلب إلى صفحة حية على جوال العميل: QR عند الكاونتر، تنبيه عند الجاهزية، وفاتورة إلكترونية من نظام نقاط البيع نفسه.
          </p>
          <div className="natural-reveal mt-9 flex flex-wrap items-center gap-4" style={revealStyle(3)}>
            <Link href="/demo" className="natural-button inline-flex min-h-12 items-center gap-2 px-6 text-base font-bold">
              جرّب سيناريو الطلب <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a href="#pricing" className="natural-secondary-link">
              شاهد الأسعار <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <div className="natural-reveal mt-12 flex flex-wrap gap-x-7 gap-y-4 border-t border-[var(--brand-line)] pt-6 text-sm text-[var(--brand-muted)]" style={revealStyle(4)} dir="ltr">
            <span className="font-mono tracking-[0.12em]">POS → QR</span>
            <span className="font-mono tracking-[0.12em]">ORDER → PHONE</span>
            <span className="font-mono tracking-[0.12em]">READY → RECEIPT</span>
          </div>
        </div>

        <div
          className="hero-visual natural-reveal relative min-h-[540px] lg:min-h-[620px]"
          style={{ ...revealStyle(2), "--px": pointer.x, "--py": pointer.y } as CSSProperties}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setPointer({ x: 0, y: 0 })}
        >
          <figure className="hero-photo relative h-[430px] overflow-hidden rounded-lg border border-[var(--brand-line)] sm:h-[520px] lg:mt-10">
            <img
              src="/baldour-studio/hero.svg"
              alt="مقهى هادئ مع مشروبات على الكاونتر"
              loading="eager"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <figcaption className="absolute bottom-4 right-4 rounded-md bg-[#000A25]/88 px-3 py-2 text-xs font-semibold text-[#F1F5F8] backdrop-blur-sm">
              محاكاة طلب كاشير · #511
            </figcaption>
          </figure>

          <div className="phone-shell absolute -bottom-1 left-0 w-[246px] sm:left-8 sm:w-[278px]">
            <div className="phone-frame" aria-label="معاينة جوال العميل">
              <div className="phone-screen">
                <div className="flex items-center justify-between">
                  <BrandMark compact />
                  <span className="rounded-full border border-[var(--brand-line)] px-2.5 py-1 font-mono text-[10px] text-[var(--brand-muted)]" dir="ltr">
                    #511
                  </span>
                </div>
                <div className="mt-9">
                  <div className="text-xs font-semibold text-[var(--brand-muted)]">حالة الطلب الآن</div>
                  <div className="mt-3 font-display text-2xl font-bold">{demo.title}</div>
                  <p className="mt-2 min-h-11 text-sm leading-6 text-[var(--brand-ink-soft)]">{demo.detail}</p>
                </div>
                <div className="mt-6 grid grid-cols-4 gap-1.5" aria-label="مراحل الطلب">
                  {DEMO_STEPS.map((step, index) => (
                    <span key={step.key} className={`h-1 rounded-full ${index <= demoIndex ? "bg-[var(--brand-primary)]" : "bg-[var(--brand-line)]"}`} />
                  ))}
                </div>
                {showReceipt ? (
                  <Link href="/receipt/demo-511" className="phone-receipt-link">
                    <ReceiptText className="h-4 w-4" /> الفاتورة الإلكترونية
                  </Link>
                ) : (
                  <div className="phone-receipt-placeholder">
                    <Phone className="h-4 w-4" /> يتابع من الجوال
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setDemoIndex((demoIndex + 1) % DEMO_STEPS.length)}
              className="natural-button mt-4 min-h-11 w-full justify-center text-sm font-bold"
              aria-label="تغيير حالة الطلب في المعاينة"
            >
              {demoIndex === DEMO_STEPS.length - 1 ? "إعادة السيناريو" : "الحالة التالية"}
            </button>
          </div>
        </div>
      </section>

      <section className="relative border-y border-[var(--brand-line)] bg-[var(--brand-surface)]" aria-labelledby="flow-title">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[120px_minmax(0,1fr)] lg:py-24">
          <div className="hidden lg:block">
            <span className="vertical-label" dir="ltr">ORDER FLOW</span>
          </div>
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="natural-eyebrow">من الكاشير إلى الجوال</p>
              <h2 id="flow-title" className="mt-4 font-display text-3xl font-bold leading-[1.45] sm:text-4xl">
                النظام يبقى خلف التجربة، لا فوقها.
              </h2>
              <p className="mt-5 text-base leading-8 text-[var(--brand-ink-soft)]">
                لا توجد شاشة جديدة على العميل ولا تسجيل إجباري. بالدور يكمل اللحظة الموجودة أصلاً عند الكاونتر.
              </p>
            </div>
            <div className="divide-y divide-[var(--brand-line)] border-y border-[var(--brand-line)]">
              {flow.map((item, index) => {
                const Icon = item.icon;
                return (
                  <article key={item.title} className="natural-reveal grid gap-4 py-7 sm:grid-cols-[44px_minmax(0,1fr)]" style={revealStyle(index + 1)}>
                    <span className="natural-icon"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    <div>
                      <h3 className="font-display text-xl font-bold">{item.title}</h3>
                      <p className="mt-2 max-w-[62ch] text-sm leading-7 text-[var(--brand-ink-soft)]">{item.text}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-24" id="identity">
        <div className="identity-board natural-reveal" style={revealStyle(1)}>
          <div className="identity-board-head">
            <BrandMark compact />
            <span className="font-mono text-xs text-[var(--brand-muted)]" dir="ltr">BRAND READY</span>
          </div>
          <div className="mt-12 flex items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[var(--brand-muted)]">هوية المنصة</div>
              <div className="mt-2 font-display text-3xl font-bold">بالدور</div>
            </div>
            <div className="flex gap-2" aria-label="ألوان الهوية">
              {["#000A25", "#11B7AD", "#6EFA9A", "#D9F8F3", "#F1F5F8"].map((color) => (
                <span key={color} className="h-10 w-10 rounded-lg border border-[var(--brand-line)]" style={{ backgroundColor: color }} title={color} />
              ))}
            </div>
          </div>
          <div className="mt-10 rounded-lg border border-[var(--brand-line)] bg-[var(--brand-bg)] p-4">
            <div className="text-xs text-[var(--brand-muted)]">لكل مطعم</div>
            <div className="mt-2 text-sm leading-7 text-[var(--brand-ink-soft)]">اسم، شعار، لون، ونبرة تنبيه مستقلة — من QR حتى شاشة العميل.</div>
          </div>
        </div>

        <div className="self-center">
          <p className="natural-eyebrow natural-reveal" style={revealStyle(1)}>هوية مطعمك</p>
          <h2 className="natural-reveal mt-4 font-display text-3xl font-bold leading-[1.45] sm:text-4xl" style={revealStyle(2)}>
            بالدور لا يغطي على علامتك.
          </h2>
          <p className="natural-reveal mt-5 max-w-[62ch] text-base leading-8 text-[var(--brand-ink-soft)]" style={revealStyle(3)}>
            شعار المطعم ولونه ينتقلان مع الطلب. وعندما يوفر الـPOS رابط فاتورة إلكترونية، يظهر كما هو بدون إعادة تصميم أو ورق إضافي.
          </p>
          <div className="natural-reveal mt-7 grid gap-3 sm:grid-cols-2" style={revealStyle(4)}>
            <div className="natural-proof"><BadgeCheck className="h-5 w-5 text-[var(--brand-primary)]" /> QR موقّع لكل طلب</div>
            <div className="natural-proof"><ReceiptText className="h-5 w-5 text-[var(--brand-primary)]" /> رابط فاتورة الـPOS</div>
          </div>
        </div>
      </section>

      <section className="border-b border-[var(--brand-line)] bg-[var(--brand-bg)]" id="brand-assets" aria-labelledby="brand-assets-title">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="max-w-[650px]">
            <p className="natural-eyebrow">الهوية المرسلة</p>
            <h2 id="brand-assets-title" className="mt-4 font-display text-3xl font-bold leading-[1.45] sm:text-4xl">
              الصور الأصلية للمشروع، داخل العرض الآن.
            </h2>
            <p className="mt-4 text-base leading-8 text-[var(--brand-ink-soft)]">
              لوحة المنتج، ولوحة الشعار، وبطاقات التعريف بالخدمة — مضافة كما وردت في مرجع الهوية.
            </p>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <figure className="brand-board sm:col-span-2 lg:col-span-1">
              <img src="/brand/baldour-product-board.jpg" alt="لوحة عرض منصة بالدور على الموقع والجوال ولوحة التحكم" loading="lazy" />
              <figcaption>عرض المنتج والشاشات</figcaption>
            </figure>
            <figure className="brand-board">
              <img src="/brand/baldour-logo-board.jpg" alt="شعار بالدور على الخلفية الكحلية" loading="lazy" />
              <figcaption>لوحة الشعار</figcaption>
            </figure>
            <figure className="brand-board">
              <img src="/brand/baldour-social-board.jpg" alt="بطاقات تعريفية بخدمة بالدور وخطواتها وتكامل نقاط البيع" loading="lazy" />
              <figcaption>بطاقات التعريف بالخدمة</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="border-y border-[var(--brand-line)] bg-[var(--brand-surface)]" id="pricing" aria-labelledby="pricing-title">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-[620px]">
              <p className="natural-eyebrow">الأسعار</p>
              <h2 id="pricing-title" className="mt-4 font-display text-3xl font-bold leading-[1.45] sm:text-4xl">
                ابدأ صغيراً، وكبّر الفروع لاحقاً.
              </h2>
              <p className="mt-4 text-sm leading-7 text-[var(--brand-ink-soft)]">
                الأسعار المعروضة للعرض التجريبي ويمكن ضبطها من إدارة الباقات قبل الإطلاق.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-[var(--brand-line)] bg-[var(--brand-bg)] p-1" aria-label="دورة الفوترة">
              <button type="button" aria-pressed={billingCycle === "monthly"} onClick={() => setBillingCycle("monthly")} className={`billing-toggle ${billingCycle === "monthly" ? "active" : ""}`}>شهري</button>
              <button type="button" aria-pressed={billingCycle === "yearly"} onClick={() => setBillingCycle("yearly")} className={`billing-toggle ${billingCycle === "yearly" ? "active" : ""}`}>سنوي</button>
            </div>
          </div>

          <div className="mt-10 grid gap-4 lg:grid-cols-[0.9fr_1.16fr_0.9fr]">
            {plans.map((plan, index) => {
              const Icon = planIcons[index] || Store;
              const price = billingCycle === "monthly" ? plan.priceMonthlyKwd : plan.priceYearlyKwd;
              const featured = plan.code === "growth";
              return (
                <article key={plan.id} className={`natural-reveal plan-card ${featured ? "featured" : ""}`} style={revealStyle(index + 1)}>
                  <div className="flex items-start justify-between gap-4">
                    <span className="natural-icon"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    {featured && <span className="rounded-md bg-[var(--brand-primary)] px-2 py-1 text-[11px] font-bold text-[var(--brand-on-primary)]">الأكثر توازناً</span>}
                  </div>
                  <h3 className="mt-6 font-display text-xl font-bold">{plan.nameAr}</h3>
                  <p className="mt-1 text-xs font-semibold tracking-[0.12em] text-[var(--brand-muted)]" dir="ltr">{plan.nameEn}</p>
                  <div className="mt-6 flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-bold text-[var(--brand-primary)]" dir="ltr">{formatKwd(price)}</span>
                    <span className="text-sm font-semibold text-[var(--brand-muted)]">د.ك / {billingCycle === "monthly" ? "شهر" : "سنة"}</span>
                  </div>
                  <ul className="mt-6 space-y-3 text-sm leading-6 text-[var(--brand-ink-soft)]">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2"><Check className="mt-1 h-4 w-4 shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />{feature}</li>
                    ))}
                  </ul>
                  <Link href={`/demo?plan=${encodeURIComponent(plan.code)}`} className={`mt-8 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--brand-primary)] ${featured ? "bg-[var(--brand-primary)] text-[var(--brand-on-primary)] hover:bg-[var(--brand-ink-soft)]" : "border border-[var(--brand-line)] text-[var(--brand-ink)] hover:border-[var(--brand-primary)]"}`}>
                    جرّب هذه الباقة <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 lg:py-24" aria-labelledby="faq-title">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="natural-eyebrow">قبل ما تبدأ</p>
            <h2 id="faq-title" className="mt-4 font-display text-3xl font-bold leading-[1.45]">أسئلة قصيرة وواضحة.</h2>
          </div>
          <div className="divide-y divide-[var(--brand-line)] border-y border-[var(--brand-line)]">
            <details className="natural-details">
              <summary>هل يحتاج العميل إلى تحميل تطبيق؟</summary>
              <p>لا. يفتح مسار الويب مباشرة. عند اكتمال إعداد Apple Developer وربط App Clip، يحصل عميل iPhone على تجربة شاشة القفل الأصلية.</p>
            </details>
            <details className="natural-details">
              <summary>هل الفاتورة الإلكترونية تصدر من بالدور؟</summary>
              <p>لا. بالدور يعرض رابط الفاتورة الذي يرسله نظام نقاط البيع عبر <span dir="ltr" className="font-mono text-xs">receipt_url</span>. إذا لم يرسل الـPOS رابطاً، لا يظهر زر فاتورة مزيف.</p>
            </details>
            <details className="natural-details">
              <summary>هل يمكن تغيير هوية كل مطعم؟</summary>
              <p>نعم. الاسم والشعار واللون ونغمة التنبيه محفوظة لكل مطعم، وتظهر في صفحة العميل وشاشة الكاونتر وإعدادات iOS.</p>
            </details>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--brand-line)] bg-[var(--brand-bg)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-8 text-sm sm:px-8">
          <BrandMark />
          <nav className="flex flex-wrap gap-6 text-[var(--brand-muted)]" aria-label="روابط أسفل الصفحة">
            <Link className="natural-nav-link" href="/demo">العرض</Link>
            <Link className="natural-nav-link" href="/dashboard">المنصة</Link>
            <Link className="natural-nav-link" href="/counter/ghaymah-salmiya">الكاونتر</Link>
            <a className="natural-nav-link" href="#pricing">الأسعار</a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
