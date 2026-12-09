import { NextRequest, NextResponse } from "next/server";
import { queryAllProducts } from "@/services/productService";

// Реальний REST-ендпойнт, яким користується ЛИШЕ "unoptimized"-дерево
// (src/app/[locale]/unoptimized/**) - класичний патерн SPA/CSR, де клієнт сам
// довантажує дані через fetch(), на відміну від "optimized" сторінок
// ([locale]/[category]), які звертаються до ProductService напряму в
// серверному компоненті без проміжного API. Навмисно викликає НЕкешовану
// queryAllProducts() (не getAllProducts()) - кожен запит платить повну
// DB_LATENCY_MS, що й відповідає характеристиці "unoptimized" режиму в
// документі ("відсутнє гранулярне кешування запитів").
export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category");
  const products = await queryAllProducts();
  const filtered = category ? products.filter((p) => p.category === category) : products;
  return NextResponse.json({ products: filtered });
}
