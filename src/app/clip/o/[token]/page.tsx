import type { Metadata } from "next";
import { CustomerPagerClient } from "@/components/CustomerPagerClient";

export async function generateMetadata(): Promise<Metadata> {
  const appStoreId = process.env.APPLE_APP_STORE_ID || "0000000000";
  const clipBundleId = process.env.APPLE_APP_CLIP_BUNDLE_ID || "com.baldour.app.Clip";

  return {
    title: "بالدور App Clip | إشعار شاشة القفل المباشر",
    other: {
      "apple-itunes-app": `app-id=${appStoreId}, app-clip-bundle-id=${clipBundleId}, app-clip-display=card`,
    },
  };
}

export default async function CustomerAppClipOrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <CustomerPagerClient token={token} isAppClipRoute={true} />;
}
