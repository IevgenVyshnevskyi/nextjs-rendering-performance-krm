import { NextRequest, NextResponse } from "next/server";
import { getLabProducts } from "@/lib/labProducts";

// Джерело даних для CSR-варіанту лабораторії продуктивності: клієнтський
// компонент звертається сюди через fetch() у браузері (справжній мережевий
// запит, на відміну від SSG/ISR/SSR/RSC-stream, де getLabProducts()
// викликається напряму в межах серверного рендерингу).
export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category") || "mechanisms";
  const products = await getLabProducts(category);
  return NextResponse.json({ products });
}
