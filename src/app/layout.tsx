import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "بالدور | BALDOUR — متابعة الطلب وإشعار العملاء فور جاهزيته",
  description:
    "نظام سحابي متعدد المطاعم (SaaS) لاستبدال أجهزة نداء العملاء برمز QR فريد وتنبيهات شاشة قفل الآيفون (App Clips + Live Activities) وإشعارات أندرويد وربط Foodics و KNET.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/icon.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta name="theme-color" content="#000A25" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&family=Noto+Kufi+Arabic:wght@600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="m-0 bg-[var(--brand-bg)] text-[var(--brand-ink)] antialiased">
        {children}
      </body>
    </html>
  );
}
