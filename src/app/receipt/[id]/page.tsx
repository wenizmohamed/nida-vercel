import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, FileText, Store } from "lucide-react";

export const metadata: Metadata = {
  title: "فاتورة إلكترونية تجريبية | بالدور",
};

export const dynamic = "force-dynamic";

export default async function DemoReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ restaurant?: string; branch?: string }>;
}) {
  const { id } = await params;
  if (!/^demo-\d{1,6}$/.test(id)) notFound();
  const query = await searchParams;
  const orderNumber = id.slice(5);
  const restaurant = (query.restaurant || "مقهى غيمة المختص").slice(0, 100);
  const branch = (query.branch || "فرع السالمية").slice(0, 120);

  return (
    <main className="min-h-dvh bg-[var(--brand-bg)] px-4 py-8 text-[var(--brand-ink)] sm:py-12">
      <div className="mx-auto max-w-md">
        <Link href="/demo" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-bold text-[var(--brand-ink-soft)] transition-colors hover:text-[var(--brand-primary)]">
          <ArrowRight className="h-4 w-4" /> العودة إلى العرض التفاعلي
        </Link>
        <article className="border border-[var(--brand-line)] bg-[var(--brand-surface)] p-6 shadow-[0_20px_60px_oklch(var(--brand-ink-oklch)/0.08)] sm:p-8">
          <header className="flex items-start justify-between gap-4 border-b border-dashed border-[var(--brand-line)] pb-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-on-primary)]"><Store className="h-5 w-5" /></span>
              <div><h1 className="font-display text-lg font-bold">{restaurant}</h1><p className="mt-1 text-xs text-[var(--brand-ink-soft)]">{branch}</p></div>
            </div>
            <FileText className="h-6 w-6 text-[var(--brand-primary)]" aria-hidden="true" />
          </header>

          <div className="flex items-center justify-between py-5">
            <div><div className="text-xs text-[var(--brand-muted)]">رقم فاتورة نقطة البيع</div><div className="mt-1 font-mono text-3xl font-bold" dir="ltr">#{orderNumber}</div></div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800"><CheckCircle2 className="h-3.5 w-3.5" /> مدفوعة</span>
          </div>

          <div className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-bold leading-5 text-amber-900">فاتورة تجريبية لتوضيح تجربة رابط POS داخل بالدور</div>

          <table className="w-full border-collapse text-sm" aria-label="عناصر الفاتورة التجريبية">
            <thead><tr className="border-b border-[var(--brand-line)] text-xs text-[var(--brand-muted)]"><th className="py-3 text-right font-semibold">الصنف</th><th className="py-3 text-center font-semibold">الكمية</th><th className="py-3 text-left font-semibold">السعر</th></tr></thead>
            <tbody className="divide-y divide-[var(--brand-line)]">
              <tr><td className="py-4">سبانيش لاتيه</td><td className="py-4 text-center font-mono">2</td><td className="py-4 text-left font-mono" dir="ltr">3.700</td></tr>
              <tr><td className="py-4">سينامون رول بيكان كراميل</td><td className="py-4 text-center font-mono">1</td><td className="py-4 text-left font-mono" dir="ltr">1.250</td></tr>
            </tbody>
          </table>

          <div className="mt-4 flex items-center justify-between border-t border-dashed border-[var(--brand-line)] pt-5">
            <span className="font-display text-base font-bold">الإجمالي</span>
            <span className="font-mono text-2xl font-bold text-[var(--brand-primary)]" dir="ltr">4.950 KWD</span>
          </div>
          <p className="mt-6 text-center text-xs leading-6 text-[var(--brand-muted)]">في التشغيل الفعلي، هذا الزر يفتح رابط الفاتورة الإلكترونية الذي يرسله نظام نقاط البيع عبر <span dir="ltr" className="font-mono">receipt_url</span>.</p>
        </article>
        <p className="mt-5 text-center text-xs text-[var(--brand-muted)]">تجربة الفاتورة الإلكترونية · بالدور</p>
      </div>
    </main>
  );
}
