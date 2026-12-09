"use client";

import { useEffect } from "react";

type Props = {
  strategy: "csr" | "ssr" | "ssg" | "isr" | "rsc-stream";
  category: string;
};

declare global {
  interface Window {
    __labVitals?: Record<string, number>;
  }
}

// T_TTFB - Navigation Timing API. На відміну від Paint Timing/LCP API, ця
// метрика не залежить від document.visibilityState і надійно фіксується
// незалежно від того, чи вважає інструмент автоматизації браузера вкладку
// видимою в конкретний момент (див. докладне пояснення в
// ContentReadyMarker.tsx щодо причини відмови від FCP/LCP на користь TTC).
export default function VitalsReporter({ strategy, category }: Props) {
  useEffect(() => {
    const [navEntry] = performance.getEntriesByType(
      "navigation"
    ) as PerformanceNavigationTiming[];
    if (!navEntry) return;

    const value = Math.max(navEntry.responseStart, 0);
    window.__labVitals = window.__labVitals ?? {};
    window.__labVitals["TTFB"] = value;
    fetch("/api/lab-metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ strategy, category, metric: "TTFB", value }),
      keepalive: true,
    }).catch(() => {});
  }, [strategy, category]);

  return null;
}
