"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    __mountBaldourStudio?: (
      root: ShadowRoot,
      heroUri: string,
      cafeUri: string,
      initialTab?: string
    ) => void;
    __baldourStudioScriptPromise?: Promise<void>;
  }
}

function loadStudioEngine(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (typeof window.__mountBaldourStudio === "function") return Promise.resolve();
  if (window.__baldourStudioScriptPromise) return window.__baldourStudioScriptPromise;

  window.__baldourStudioScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-baldour-studio-engine="1"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Engine script error")), {
        once: true,
      });
      return;
    }
    const script = document.createElement("script");
    script.src = "/baldour-studio/engine.js";
    script.async = true;
    script.setAttribute("data-baldour-studio-engine", "1");
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load /baldour-studio/engine.js"));
    document.body.appendChild(script);
  });

  return window.__baldourStudioScriptPromise;
}

export function BaldourStudioWorkspace({
  initialTab = "lab",
}: {
  initialTab?: "lab" | "tenant" | "admin" | "arch";
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (host.getAttribute("data-baldour-mounted") === "1") return;
    host.setAttribute("data-baldour-mounted", "1");

    const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    shadow.innerHTML = "";

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "/baldour-studio/styles.css";
    shadow.appendChild(link);

    let cancelled = false;
    loadStudioEngine()
      .then(() => {
        if (cancelled) return;
        if (typeof window.__mountBaldourStudio === "function") {
          window.__mountBaldourStudio(
            shadow,
            "/baldour-studio/hero.svg",
            "/baldour-studio/cafe.svg",
            initialTab
          );
        }
      })
      .catch((err) => {
        console.error("[BALDOUR Studio Mount]", err);
      });

    return () => {
      cancelled = true;
    };
  }, [initialTab]);

  return (
    <div
      ref={hostRef}
      dir="rtl"
      className="min-h-screen w-full"
      data-baldour-studio-host="1"
    />
  );
}
