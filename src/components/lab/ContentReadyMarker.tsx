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

// T_TTC (Time To Content) - власна метрика, що заміняє FCP/LCP у цьому
// експерименті. ПРИЧИНА: емпірично встановлено (контрольна перевірка перед
// серією вимірювань), що інструмент автоматизації браузера тримає вкладку у
// стані document.hidden=true між діями, які не є явним рендерингом
// (навігація сама собою НЕ переводить вкладку у видимий стан). За
// специфікацією Paint Timing/Largest Contentful Paint API браузер не формує
// записи "first-contentful-paint"/"largest-contentful-paint" для прихованої
// сторінки - тобто виміряні через них значення відображали б момент
// випадкового наступного рендер-виклику інструменту, а не реальну
// продуктивність застосунку. Тому як заміну використано власну, незалежну
// від видимості вкладки, точку виміру: момент, коли ЦЕЙ компонент (дочірній
// для LabProductGrid, рендериться лише в гілці з реальними даними, не в
// skeleton) гідратується і виконує useEffect. performance.now() за
// визначенням відлічується від navigationStart, тому це коректний аналог
// "часу до появи реального контенту" для всіх 5 стратегій:
// - SSG/ISR/SSR: дані вже в початковому HTML -> TTC ~= час гідратації;
// - RSC-stream: компонент з'являється лише після дотікання Suspense-чанка;
// - CSR: компонент з'являється лише після завершення клієнтського fetch.
export default function ContentReadyMarker({ strategy, category }: Props) {
  useEffect(() => {
    const value = performance.now();
    window.__labVitals = window.__labVitals ?? {};
    window.__labVitals["TTC"] = value;
    fetch("/api/lab-metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ strategy, category, metric: "TTC", value }),
      keepalive: true,
    }).catch(() => {});
    // Порожній масив залежностей: фіксуємо лише ПЕРШУ появу реального
    // контенту після навігації, повторні рендери тієї ж сторінки ігноруємо.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
