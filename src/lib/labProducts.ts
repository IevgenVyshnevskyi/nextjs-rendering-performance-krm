import allProducts from "@/../public/data/products";
import type { Product } from "@/types";
import { filterByCategory, delay } from "./labFilter";

// Штучна мережева затримка, спільна для всіх 5 стратегій рендерингу лабораторії
// продуктивності (розділ 2-4 КРМ). Значення обране як типова затримка відповіді
// зовнішнього API на кшталт Google Sheets (пор. src/services/googleSheets.ts) -
// без залежності від реального зовнішнього сервісу й облікових даних.
const SIMULATED_LATENCY_MS = 220;

export async function getLabProducts(category: string): Promise<Product[]> {
  await delay(SIMULATED_LATENCY_MS);
  return filterByCategory(allProducts, category);
}

export const LAB_SIMULATED_LATENCY_MS = SIMULATED_LATENCY_MS;
