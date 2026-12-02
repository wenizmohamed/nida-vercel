"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface QrCanvasProps {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  className?: string;
}

export function QrCanvas({
  value,
  size = 200,
  darkColor = "#111827",
  lightColor = "#FFFFFF",
  className = "",
}: QrCanvasProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: darkColor, light: lightColor },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size, darkColor, lightColor]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`animate-pulse rounded-xl bg-stone-200 ${className}`}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      alt="BALDOUR QR Code"
      width={size}
      height={size}
      className={`rounded-xl border border-stone-200 bg-white p-1.5 ${className}`}
    />
  );
}
