import { NextResponse } from "next/server";

export async function GET() {
  const teamId = process.env.APPLE_TEAM_ID || "XXXXXXXXXX";
  const bundleId = process.env.APPLE_BUNDLE_ID || "com.baldour.app";
  const clipBundleId = process.env.APPLE_APP_CLIP_BUNDLE_ID || `${bundleId}.Clip`;

  const aasa = {
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.${bundleId}`],
          components: [{ "/": "/o/*" }, { "/": "/clip/o/*" }],
        },
      ],
    },
    appclips: {
      apps: [`${teamId}.${clipBundleId}`],
    },
  };

  return NextResponse.json(aasa, {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
