import type { Metadata } from "next";
import { BaldourStudioWorkspace } from "@/components/BaldourStudioWorkspace";

export const metadata: Metadata = {
  title: "العرض التفاعلي | بالدور",
  description: "جرّب الكاشير وشاشة الكاونتر وجوال العميل ومسح QR في عرض بالدور التفاعلي.",
};

export default function InteractiveDemoPage() {
  return <BaldourStudioWorkspace initialTab="lab" />;
}
